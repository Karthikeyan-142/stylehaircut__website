package com.stylecut;

import com.stylecut.dto.BookingDto;
import com.stylecut.dto.PaymentDto;
import com.stylecut.entity.Barber;
import com.stylecut.entity.PaymentTransaction;
import com.stylecut.entity.SalonService;
import com.stylecut.enums.BookingStatus;
import com.stylecut.enums.PaymentStatus;
import com.stylecut.exception.PaymentVerificationException;
import com.stylecut.integration.payment.RazorpayClientService;
import com.stylecut.repository.BarberRepository;
import com.stylecut.repository.PaymentRepository;
import com.stylecut.repository.SalonServiceRepository;
import com.stylecut.service.BookingService;
import com.stylecut.service.PaymentService;
import com.stylecut.util.HmacUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class PaymentServiceTest {

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private SalonServiceRepository serviceRepository;

    @Autowired
    private BarberRepository barberRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Value("${razorpay.key-secret}")
    private String keySecret;

    private SalonService testService;
    private Barber testBarber;
    private BookingDto.BookingResponse testBooking;

    @BeforeEach
    void setUp() {
        testService = serviceRepository.save(new SalonService("Hair Wash and Styling", "Shampoo and blowdry", 150, 30));
        testBarber = barberRepository.save(new Barber("Marcus Ray", 8, "Quiffs", "marcus.svg", "10:00 - 19:00"));

        BookingDto.BookingRequest req = new BookingDto.BookingRequest();
        req.setServiceId(testService.getId());
        req.setBarberId(testBarber.getId());
        req.setAppointmentDate(LocalDate.now().plusDays(1));
        req.setStartTime("15:00");
        req.setCustomerName("Pay Test");
        req.setCustomerPhone("+919876543999");
        req.setCustomerEmail("paytest@example.com");
        req.setPaymentOption("ONLINE_FULL");

        testBooking = bookingService.createBooking(req, null);
    }

    @Test
    void testCreatePaymentOrderReturnsOrderId() {
        PaymentDto.CreateOrderRequest orderReq = new PaymentDto.CreateOrderRequest(testBooking.getId(), null);
        PaymentDto.CreateOrderResponse orderRes = paymentService.createPaymentOrder(orderReq);

        assertNotNull(orderRes.getOrderId());
        assertEquals(15000L, orderRes.getAmountMinor()); // 150 INR = 15000 paise
        assertEquals("INR", orderRes.getCurrency());
    }

    @Test
    void testValidPaymentSignatureConfirmsBooking() {
        PaymentDto.CreateOrderRequest orderReq = new PaymentDto.CreateOrderRequest(testBooking.getId(), null);
        PaymentDto.CreateOrderResponse orderRes = paymentService.createPaymentOrder(orderReq);

        String orderId = orderRes.getOrderId();
        String paymentId = "pay_test_" + System.currentTimeMillis();
        // Compute valid HMAC SHA256 signature
        String validSignature = HmacUtil.calculateHmacSha256(orderId + "|" + paymentId, keySecret);

        PaymentDto.PaymentVerificationRequest verifyReq = new PaymentDto.PaymentVerificationRequest();
        verifyReq.setBookingId(testBooking.getId());
        verifyReq.setRazorpay_order_id(orderId);
        verifyReq.setRazorpay_payment_id(paymentId);
        verifyReq.setRazorpay_signature(validSignature);

        PaymentDto.PaymentVerificationResponse response = paymentService.verifyPayment(verifyReq);

        assertTrue(response.isVerified());
        assertEquals(BookingStatus.CONFIRMED.name(), response.getBooking().getBookingStatus());
        assertEquals(PaymentStatus.PAID.name(), response.getBooking().getPaymentStatus());
    }

    @Test
    void testInvalidPaymentSignatureThrowsException() {
        PaymentDto.CreateOrderRequest orderReq = new PaymentDto.CreateOrderRequest(testBooking.getId(), null);
        PaymentDto.CreateOrderResponse orderRes = paymentService.createPaymentOrder(orderReq);

        PaymentDto.PaymentVerificationRequest verifyReq = new PaymentDto.PaymentVerificationRequest();
        verifyReq.setBookingId(testBooking.getId());
        verifyReq.setRazorpay_order_id(orderRes.getOrderId());
        verifyReq.setRazorpay_payment_id("pay_tampered_123");
        verifyReq.setRazorpay_signature("tampered_invalid_signature_hash");

        assertThrows(PaymentVerificationException.class, () -> paymentService.verifyPayment(verifyReq));
    }
}
