package com.stylecut;

import com.stylecut.dto.BookingDto;
import com.stylecut.entity.Barber;
import com.stylecut.entity.SalonService;
import com.stylecut.enums.BookingStatus;
import com.stylecut.exception.SlotUnavailableException;
import com.stylecut.repository.BarberRepository;
import com.stylecut.repository.BookingRepository;
import com.stylecut.repository.SalonServiceRepository;
import com.stylecut.service.BookingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class BookingServiceTest {

    @Autowired
    private BookingService bookingService;

    @Autowired
    private SalonServiceRepository serviceRepository;

    @Autowired
    private BarberRepository barberRepository;

    @Autowired
    private BookingRepository bookingRepository;

    private SalonService testService;
    private Barber testBarber;

    @BeforeEach
    void setUp() {
        testService = serviceRepository.save(new SalonService("Premium Fade Cut", "Consultation and fade", 250, 45));
        testBarber = barberRepository.save(new Barber("Arjun Sharma", 12, "Fades", "arjun.svg", "09:00 - 18:00"));
    }

    @Test
    void testBookingUsesAuthoritativeDatabasePrice() {
        BookingDto.BookingRequest req = new BookingDto.BookingRequest();
        req.setServiceId(testService.getId());
        req.setBarberId(testBarber.getId());
        req.setAppointmentDate(LocalDate.now().plusDays(2));
        req.setStartTime("10:00");
        req.setCustomerName("Rohan Test");
        req.setCustomerPhone("+919876543299");
        req.setCustomerEmail("rohan@test.com");
        req.setPaymentOption("PAY_AT_SALON");

        BookingDto.BookingResponse res = bookingService.createBooking(req, null);

        assertNotNull(res.getId());
        assertEquals("SC-", res.getBookingReference().substring(0, 3));
        // Verify price was fetched authoritatively from testService (250)
        assertEquals(250, res.getTotalAmount());
        assertEquals(BookingStatus.CONFIRMED.name(), res.getBookingStatus());
    }

    @Test
    void testConcurrentBookingConflictThrowsSlotUnavailableException() {
        LocalDate date = LocalDate.now().plusDays(3);
        String slot = "11:00";

        BookingDto.BookingRequest req1 = new BookingDto.BookingRequest();
        req1.setServiceId(testService.getId());
        req1.setBarberId(testBarber.getId());
        req1.setAppointmentDate(date);
        req1.setStartTime(slot);
        req1.setCustomerName("First Customer");
        req1.setCustomerPhone("+919876543111");
        req1.setCustomerEmail("first@test.com");

        bookingService.createBooking(req1, null);

        // Attempting to book the same barber for the same overlapping slot
        BookingDto.BookingRequest req2 = new BookingDto.BookingRequest();
        req2.setServiceId(testService.getId());
        req2.setBarberId(testBarber.getId());
        req2.setAppointmentDate(date);
        req2.setStartTime(slot);
        req2.setCustomerName("Second Customer");
        req2.setCustomerPhone("+919876543222");
        req2.setCustomerEmail("second@test.com");

        assertThrows(SlotUnavailableException.class, () -> bookingService.createBooking(req2, null));
    }

    @Test
    void testCancelBookingUpdatesStatus() {
        BookingDto.BookingRequest req = new BookingDto.BookingRequest();
        req.setServiceId(testService.getId());
        req.setBarberId(testBarber.getId());
        req.setAppointmentDate(LocalDate.now().plusDays(4));
        req.setStartTime("14:00");
        req.setCustomerName("Cancel Test");
        req.setCustomerPhone("+919876543333");
        req.setCustomerEmail("cancel@test.com");

        BookingDto.BookingResponse created = bookingService.createBooking(req, null);
        BookingDto.BookingResponse cancelled = bookingService.cancelBooking(created.getId(), null, true, "Customer changed mind");

        assertEquals(BookingStatus.CANCELLED.name(), cancelled.getBookingStatus());
    }
}
