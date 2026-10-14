package com.stylecut;

import com.stylecut.dto.AdminDto;
import com.stylecut.dto.BookingDto;
import com.stylecut.dto.PaymentDto;
import com.stylecut.entity.Barber;
import com.stylecut.entity.SalonService;
import com.stylecut.exception.PaymentVerificationException;
import com.stylecut.repository.BarberRepository;
import com.stylecut.repository.SalonServiceRepository;
import com.stylecut.service.AdminService;
import com.stylecut.service.AvailabilityService;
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
public class WebhookAndAvailabilityTest {

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private AvailabilityService availabilityService;

    @Autowired
    private AdminService adminService;

    @Autowired
    private SalonServiceRepository serviceRepository;

    @Autowired
    private BarberRepository barberRepository;

    @Value("${razorpay.webhook-secret}")
    private String webhookSecret;

    private SalonService testService;
    private Barber testBarber;
    private BookingDto.BookingResponse testBooking;

    @BeforeEach
    void setUp() {
        testService = serviceRepository.save(new SalonService("Executive Haircut", "Haircut and wash", 200, 30));
        testBarber = barberRepository.save(new Barber("Dev Patel", 6, "Fades", "dev.svg", "09:00 - 18:00"));

        BookingDto.BookingRequest req = new BookingDto.BookingRequest();
        req.setServiceId(testService.getId());
        req.setBarberId(testBarber.getId());
        req.setAppointmentDate(LocalDate.now().plusDays(2));
        req.setStartTime("12:00");
        req.setCustomerName("Webhook Test");
        req.setCustomerPhone("+919876541234");
        req.setCustomerEmail("webhook@test.com");

        testBooking = bookingService.createBooking(req, null);
    }

    @Test
    void testAvailabilityReturnsValidSlots() {
        BookingDto.AvailabilityResponse res = availabilityService.getAvailableSlots(
                LocalDate.now().plusDays(2),
                testBarber.getId(),
                testService.getId()
        );

        assertNotNull(res.getSlots());
        assertFalse(res.getSlots().isEmpty());
        // Verify slot booked at 12:00 is marked unavailable
        boolean slot12IsUnavailable = res.getSlots().stream()
                .filter(s -> s.getTime().equals("12:00"))
                .allMatch(s -> !s.isAvailable());
        assertTrue(slot12IsUnavailable, "Slot 12:00 must be marked unavailable after booking");
    }

    @Test
    void testWebhookSignatureVerificationAndIdempotency() {
        PaymentDto.CreateOrderRequest orderReq = new PaymentDto.CreateOrderRequest(testBooking.getId(), null);
        PaymentDto.CreateOrderResponse orderRes = paymentService.createPaymentOrder(orderReq);

        String paymentId = "pay_webhook_test_" + System.currentTimeMillis();
        String rawWebhookPayload = "{"
                + "\"event\":\"payment.captured\","
                + "\"payload\":{"
                + "  \"payment\":{"
                + "    \"entity\":{"
                + "      \"id\":\"" + paymentId + "\","
                + "      \"order_id\":\"" + orderRes.getOrderId() + "\","
                + "      \"amount\":20000,"
                + "      \"status\":\"captured\""
                + "    }"
                + "  }"
                + "}"
                + "}";

        String signature = HmacUtil.calculateHmacSha256(rawWebhookPayload, webhookSecret);

        // First delivery -> processes event
        assertDoesNotThrow(() -> paymentService.processWebhook(rawWebhookPayload, signature));

        // Duplicate delivery -> idempotent, ignored safely without failure
        assertDoesNotThrow(() -> paymentService.processWebhook(rawWebhookPayload, signature));
    }

    @Test
    void testInvalidWebhookSignatureThrowsException() {
        String payload = "{\"event\":\"payment.failed\"}";
        assertThrows(PaymentVerificationException.class, () ->
                paymentService.processWebhook(payload, "invalid_webhook_sig")
        );
    }

    @Test
    void testAdminDashboardMetricsAggregation() {
        AdminDto.AdminDashboardStatsDto stats = adminService.getDashboardStats();
        assertNotNull(stats);
        assertTrue(stats.getTotalBookings() >= 1);
    }
}
