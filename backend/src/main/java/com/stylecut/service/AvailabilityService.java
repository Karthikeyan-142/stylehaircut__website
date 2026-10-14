package com.stylecut.service;

import com.stylecut.dto.BookingDto;
import com.stylecut.entity.Barber;
import com.stylecut.entity.Booking;
import com.stylecut.entity.SalonService;
import com.stylecut.repository.BarberRepository;
import com.stylecut.repository.BookingRepository;
import com.stylecut.repository.SalonServiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class AvailabilityService {

    private final BookingRepository bookingRepository;
    private final BarberRepository barberRepository;
    private final SalonServiceRepository serviceRepository;

    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");
    private static final ZoneId TIMEZONE = ZoneId.of("Asia/Kolkata");

    public AvailabilityService(
            BookingRepository bookingRepository,
            BarberRepository barberRepository,
            SalonServiceRepository serviceRepository) {
        this.bookingRepository = bookingRepository;
        this.barberRepository = barberRepository;
        this.serviceRepository = serviceRepository;
    }

    @Transactional(readOnly = true)
    public BookingDto.AvailabilityResponse getAvailableSlots(LocalDate date, Long barberId, Long serviceId) {
        SalonService service = (serviceId != null) 
                ? serviceRepository.findById(serviceId).orElse(null) 
                : null;
        int durationMinutes = (service != null && service.getDurationMinutes() != null) 
                ? service.getDurationMinutes() 
                : 30;

        List<Barber> barbersToCheck;
        String barberNameDisplay;

        if (barberId == null || barberId == 0) {
            barbersToCheck = barberRepository.findByActiveTrue();
            barberNameDisplay = "Any Available Barber";
        } else {
            Barber b = barberRepository.findById(barberId).orElse(null);
            if (b != null) {
                barbersToCheck = List.of(b);
                barberNameDisplay = b.getName();
            } else {
                barbersToCheck = barberRepository.findByActiveTrue();
                barberNameDisplay = "Any Available Barber";
            }
        }

        List<BookingDto.AvailabilitySlotDto> slots = new ArrayList<>();
        LocalTime opening = LocalTime.of(9, 0);
        LocalTime closing = LocalTime.of(20, 0);

        LocalTime nowTime = LocalTime.now(TIMEZONE);
        LocalDate today = LocalDate.now(TIMEZONE);

        LocalTime currentSlot = opening;
        while (!currentSlot.plusMinutes(durationMinutes).isAfter(closing)) {
            LocalTime slotEnd = currentSlot.plusMinutes(durationMinutes);
            String timeStr = currentSlot.format(TIME_FMT);

            // Check if slot is in the past for today's date
            boolean isPast = date.isEqual(today) && currentSlot.isBefore(nowTime.plusMinutes(15));
            boolean isAvailable = false;

            if (!isPast && !date.isBefore(today)) {
                // If specific barber, check that barber
                // If "any barber", available if AT LEAST ONE barber is free!
                for (Barber b : barbersToCheck) {
                    List<Booking> conflicts = bookingRepository.findOverlappingBookings(
                            b.getId(), date, currentSlot, slotEnd
                    );
                    if (conflicts.isEmpty()) {
                        isAvailable = true;
                        break;
                    }
                }
            }

            slots.add(new BookingDto.AvailabilitySlotDto(timeStr, isAvailable));
            currentSlot = currentSlot.plusMinutes(30); // 30-minute interval grid
        }

        return new BookingDto.AvailabilityResponse(date, barberId, barberNameDisplay, slots);
    }
}
