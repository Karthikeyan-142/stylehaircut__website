package com.stylecut.service;

import com.stylecut.dto.BookingDto;
import com.stylecut.dto.PaymentDto;
import com.stylecut.entity.Booking;
import com.stylecut.entity.PaymentTransaction;
import com.stylecut.entity.RefundRecord;
import com.stylecut.entity.WebhookEventRecord;
import com.stylecut.enums.BookingStatus;
import com.stylecut.enums.PaymentStatus;
import com.stylecut.enums.RefundStatus;
import com.stylecut.exception.PaymentVerificationException;
import com.stylecut.exception.ResourceNotFoundException;
import com.stylecut.integration.payment.RazorpayClientService;
import com.stylecut.repository.BookingRepository;
import com.stylecut.repository.PaymentRepository;
import com.stylecut.repository.RefundRepository;
import com.stylecut.repository.WebhookEventRepository;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final WebhookEventRepository webhookEventRepository;
    private final RazorpayClientService razorpayClientService;
    private final NotificationService notificationService;
    private final BookingService bookingService;

    public PaymentService(
            BookingRepository bookingRepository,
            PaymentRepository paymentRepository,
            RefundRepository refundRepository,
            WebhookEventRepository webhookEventRepository,
            RazorpayClientService razorpayClientService,
            NotificationService notificationService,
            BookingService bookingService) {
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.webhookEventRepository = webhookEventRepository;
        this.razorpayClientService = razorpayClientService;
        this.notificationService = notificationService;
        this.bookingService = bookingService;
    }

    /**
     * Creates an authoritative Razorpay order for a booking.
     */
    @Transactional
    public PaymentDto.CreateOrderResponse createPaymentOrder(PaymentDto.CreateOrderRequest request) {
        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + request.getBookingId()));

        // Authoritative amount calculation in minor units (paise)
        long amountPaise = (long) booking.getTotalAmount() * 100L;

        String razorpayOrderId = razorpayClientService.createOrder(
                amountPaise,
                booking.getBookingReference()
        );

        PaymentTransaction payment = new PaymentTransaction();
        payment.setBooking(booking);
        payment.setGateway("RAZORPAY");
        payment.setGatewayOrderId(razorpayOrderId);
        payment.setAmountMinor(amountPaise);
        payment.setCurrency(razorpayClientService.getCurrency());
        payment.setStatus(PaymentStatus.CREATED);
        payment.setSignatureVerified(false);

        paymentRepository.save(payment);

        return new PaymentDto.CreateOrderResponse(
                razorpayOrderId,
                amountPaise,
                razorpayClientService.getCurrency(),
                razorpayClientService.getKeyId(),
                booking.getId()
        );
    }

    /**
     * Verifies server-side Razorpay signature and finalizes payment & booking.
     */
    @Transactional
    public PaymentDto.PaymentVerificationResponse verifyPayment(PaymentDto.PaymentVerificationRequest request) {
        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + request.getBookingId()));

        PaymentTransaction payment = paymentRepository.findByGatewayOrderId(request.getRazorpay_order_id())
                .orElseThrow(() -> new ResourceNotFoundException("Payment transaction not found for order: " + request.getRazorpay_order_id()));

        // Cryptographic HMAC Verification
        boolean isValidSignature = razorpayClientService.verifyPaymentSignature(
                request.getRazorpay_order_id(),
                request.getRazorpay_payment_id(),
                request.getRazorpay_signature()
        );

        if (!isValidSignature) {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason("Invalid signature hash detected.");
            paymentRepository.save(payment);
            throw new PaymentVerificationException("Payment verification failed: Invalid digital signature.");
        }

        // Signature Verified Successfully!
        payment.setGatewayPaymentId(request.getRazorpay_payment_id());
        payment.setStatus(PaymentStatus.PAID);
        payment.setSignatureVerified(true);
        payment.setVerifiedAt(LocalDateTime.now());
        paymentRepository.save(payment);

        // Update Booking Transactionally
        booking.setBookingStatus(BookingStatus.CONFIRMED);
        booking.setPaymentStatus(PaymentStatus.PAID);
        booking.setAmountPaid(booking.getTotalAmount());
        Booking confirmedBooking = bookingRepository.save(booking);

        // Send verified WhatsApp notifications to customer and salon owner
        notificationService.notifyPaymentVerified(confirmedBooking, request.getRazorpay_payment_id());

        BookingDto.BookingResponse bookingRes = bookingService.mapToResponse(confirmedBooking);
        bookingRes.setTransactionReference(request.getRazorpay_payment_id());

        PaymentDto.PaymentSummaryDto paySummary = new PaymentDto.PaymentSummaryDto(
                payment.getId(),
                payment.getGatewayOrderId(),
                payment.getGatewayPaymentId(),
                payment.getAmountMinor(),
                payment.getStatus().name(),
                payment.isSignatureVerified()
        );

        return new PaymentDto.PaymentVerificationResponse(
                true,
                "Payment successfully verified and appointment confirmed.",
                bookingRes,
                paySummary
        );
    }

    /**
     * Processes incoming Razorpay webhooks idempotently with signature verification.
     */
    @Transactional
    public void processWebhook(String rawPayload, String signature) {
        boolean valid = razorpayClientService.verifyWebhookSignature(rawPayload, signature);
        if (!valid) {
            throw new PaymentVerificationException("Webhook signature verification failed.");
        }

        JSONObject root = new JSONObject(rawPayload);
        String event = root.optString("event");
        JSONObject payloadObj = root.optJSONObject("payload");
        if (payloadObj == null) return;

        JSONObject paymentObj = payloadObj.optJSONObject("payment");
        JSONObject entity = (paymentObj != null) ? paymentObj.optJSONObject("entity") : null;
        if (entity == null) return;

        String paymentId = entity.optString("id");
        String orderId = entity.optString("order_id");

        // Idempotency check
        if (webhookEventRepository.existsByEventId(paymentId + "_" + event)) {
            log.info("Webhook event already processed: {}", paymentId + "_" + event);
            return;
        }

        WebhookEventRecord eventRecord = new WebhookEventRecord(paymentId + "_" + event, event, rawPayload);
        webhookEventRepository.save(eventRecord);

        if ("payment.captured".equalsIgnoreCase(event)) {
            paymentRepository.findByGatewayOrderId(orderId).ifPresent(payment -> {
                if (payment.getStatus() != PaymentStatus.PAID) {
                    payment.setGatewayPaymentId(paymentId);
                    payment.setStatus(PaymentStatus.PAID);
                    payment.setSignatureVerified(true);
                    payment.setVerifiedAt(LocalDateTime.now());
                    paymentRepository.save(payment);

                    Booking b = payment.getBooking();
                    b.setBookingStatus(BookingStatus.CONFIRMED);
                    b.setPaymentStatus(PaymentStatus.PAID);
                    b.setAmountPaid(b.getTotalAmount());
                    bookingRepository.save(b);

                    notificationService.notifyPaymentVerified(b, paymentId);
                }
            });
        }
    }

    /**
     * Admin-controlled server-side refund dispatch.
     */
    @Transactional
    public PaymentDto.RefundResponse processRefund(Long paymentId, PaymentDto.RefundRequest request) {
        PaymentTransaction payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment transaction not found: " + paymentId));

        if (payment.getStatus() != PaymentStatus.PAID) {
            throw new IllegalStateException("Only PAID transactions are eligible for refund.");
        }

        long refundAmountPaise = (long) request.getAmount() * 100L;
        if (refundAmountPaise > payment.getAmountMinor()) {
            throw new IllegalArgumentException("Refund amount cannot exceed the original transaction value.");
        }

        String gatewayRefundId = razorpayClientService.processRefund(
                payment.getGatewayPaymentId(),
                refundAmountPaise,
                request.getReason()
        );

        RefundRecord record = new RefundRecord();
        record.setPayment(payment);
        record.setGatewayRefundId(gatewayRefundId);
        record.setAmountMinor(refundAmountPaise);
        record.setStatus(RefundStatus.PROCESSED);
        record.setReason(request.getReason());
        refundRepository.save(record);

        payment.setStatus(PaymentStatus.REFUNDED);
        paymentRepository.save(payment);

        Booking booking = payment.getBooking();
        booking.setPaymentStatus(PaymentStatus.REFUNDED);
        booking.setBookingStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        return new PaymentDto.RefundResponse(
                gatewayRefundId,
                refundAmountPaise,
                RefundStatus.PROCESSED.name(),
                "Refund processed successfully."
        );
    }

    @Transactional(readOnly = true)
    public List<PaymentTransaction> getAllPayments() {
        return paymentRepository.findAll();
    }
}
