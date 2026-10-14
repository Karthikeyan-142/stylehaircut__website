package com.stylecut.service;

import com.stylecut.dto.BookingDto;
import com.stylecut.entity.*;
import com.stylecut.enums.BookingStatus;
import com.stylecut.enums.PaymentStatus;
import com.stylecut.exception.ResourceNotFoundException;
import com.stylecut.exception.SlotUnavailableException;
import com.stylecut.exception.UnauthorizedAccessException;
import com.stylecut.repository.*;
import com.stylecut.util.BookingReferenceGenerator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final SalonServiceRepository serviceRepository;
    private final BarberRepository barberRepository;
    private final HairstyleRepository hairstyleRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    public BookingService(
            BookingRepository bookingRepository,
            SalonServiceRepository serviceRepository,
            BarberRepository barberRepository,
            HairstyleRepository hairstyleRepository,
            UserRepository userRepository,
            NotificationService notificationService) {
        this.bookingRepository = bookingRepository;
        this.serviceRepository = serviceRepository;
        this.barberRepository = barberRepository;
        this.hairstyleRepository = hairstyleRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public BookingDto.BookingResponse createBooking(BookingDto.BookingRequest request, Long currentUserId) {
        // 1. Authoritative price from Database
        SalonService service = serviceRepository.findById(request.getServiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Selected salon service not found: " + request.getServiceId()));

        if (!service.isActive()) {
            throw new IllegalArgumentException("The selected service is currently deactivated.");
        }

        // 2. Parse appointment timing
        LocalTime startTime = LocalTime.parse(request.getStartTime(), TIME_FMT);
        int durationMinutes = service.getDurationMinutes();
        LocalTime endTime = startTime.plusMinutes(durationMinutes);

        // 3. Select Barber or assign from available
        Barber assignedBarber = null;
        if (request.getBarberId() != null && request.getBarberId() > 0) {
            assignedBarber = barberRepository.findById(request.getBarberId())
                    .orElseThrow(() -> new ResourceNotFoundException("Barber not found with id: " + request.getBarberId()));

            // Concurrency check: verify barber is not already booked in this slot
            List<Booking> conflicts = bookingRepository.findOverlappingBookings(
                    assignedBarber.getId(), request.getAppointmentDate(), startTime, endTime
            );
            if (!conflicts.isEmpty()) {
                throw new SlotUnavailableException(String.format(
                        "Barber %s is no longer available on %s between %s and %s.",
                        assignedBarber.getName(), request.getAppointmentDate(), startTime, endTime
                ));
            }
        } else {
            // Find first available active barber
            List<Barber> activeBarbers = barberRepository.findByActiveTrue();
            for (Barber b : activeBarbers) {
                List<Booking> conflicts = bookingRepository.findOverlappingBookings(
                        b.getId(), request.getAppointmentDate(), startTime, endTime
                );
                if (conflicts.isEmpty()) {
                    assignedBarber = b;
                    break;
                }
            }

            if (assignedBarber == null) {
                throw new SlotUnavailableException("No barbers are available at this time slot. Please choose another time.");
            }
        }

        // 4. Hairstyle selection
        Hairstyle hairstyle = null;
        if (request.getHairstyleId() != null && request.getHairstyleId() > 0) {
            hairstyle = hairstyleRepository.findById(request.getHairstyleId()).orElse(null);
        }

        // 5. Customer entity association
        User customerUser = null;
        if (currentUserId != null) {
            customerUser = userRepository.findById(currentUserId).orElse(null);
        } else if (request.getCustomerEmail() != null) {
            customerUser = userRepository.findByEmail(request.getCustomerEmail()).orElse(null);
        }

        // 6. Build Booking record
        Booking booking = new Booking();
        booking.setBookingReference(BookingReferenceGenerator.generate());
        booking.setCustomer(customerUser);
        booking.setCustomerName(request.getCustomerName().trim());
        booking.setCustomerPhone(request.getCustomerPhone().trim());
        booking.setCustomerEmail(request.getCustomerEmail().trim());
        booking.setService(service);
        booking.setBarber(assignedBarber);
        booking.setHairstyle(hairstyle);
        booking.setAppointmentDate(request.getAppointmentDate());
        booking.setStartTime(startTime);
        booking.setEndTime(endTime);
        booking.setTotalAmount(service.getPrice()); // Authoritative price from DB!
        booking.setPaymentOption(request.getPaymentOption());

        if ("PAY_AT_SALON".equalsIgnoreCase(request.getPaymentOption())) {
            booking.setBookingStatus(BookingStatus.CONFIRMED);
            booking.setPaymentStatus(PaymentStatus.PENDING);
            booking.setAmountPaid(0);
        } else {
            booking.setBookingStatus(BookingStatus.PENDING_PAYMENT);
            booking.setPaymentStatus(PaymentStatus.CREATED);
            booking.setAmountPaid(0);
        }

        Booking saved = bookingRepository.save(booking);

        // If Pay at salon, dispatch WhatsApp alert immediately
        if ("PAY_AT_SALON".equalsIgnoreCase(request.getPaymentOption())) {
            notificationService.notifyPaymentVerified(saved, "PAY_AT_SALON");
        }

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<BookingDto.BookingResponse> getCustomerBookings(Long customerId) {
        return bookingRepository.findByCustomerIdOrderByAppointmentDateDescStartTimeDesc(customerId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public BookingDto.BookingResponse getBookingById(Long bookingId, Long currentUserId, boolean isAdmin) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));

        if (!isAdmin && (booking.getCustomer() == null || !booking.getCustomer().getId().equals(currentUserId))) {
            throw new UnauthorizedAccessException("You are not authorized to view this booking.");
        }

        return mapToResponse(booking);
    }

    @Transactional
    public BookingDto.BookingResponse cancelBooking(Long bookingId, Long currentUserId, boolean isAdmin, String reason) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));

        if (!isAdmin && (booking.getCustomer() == null || !booking.getCustomer().getId().equals(currentUserId))) {
            throw new UnauthorizedAccessException("You are not authorized to cancel this booking.");
        }

        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            throw new IllegalStateException("Appointment is already cancelled.");
        }

        booking.setBookingStatus(BookingStatus.CANCELLED);
        if (booking.getPaymentStatus() == PaymentStatus.PAID) {
            booking.setPaymentStatus(PaymentStatus.REFUND_PENDING);
        }

        Booking updated = bookingRepository.save(booking);
        return mapToResponse(updated);
    }

    @Transactional
    public BookingDto.BookingResponse rescheduleBooking(Long bookingId, Long currentUserId, boolean isAdmin, BookingDto.RescheduleRequest request) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));

        if (!isAdmin && (booking.getCustomer() == null || !booking.getCustomer().getId().equals(currentUserId))) {
            throw new UnauthorizedAccessException("You are not authorized to modify this booking.");
        }

        LocalTime newStart = LocalTime.parse(request.getNewTime(), TIME_FMT);
        int duration = booking.getService().getDurationMinutes();
        LocalTime newEnd = newStart.plusMinutes(duration);

        // Check conflicts
        if (booking.getBarber() != null) {
            List<Booking> conflicts = bookingRepository.findOverlappingBookings(
                    booking.getBarber().getId(), request.getNewDate(), newStart, newEnd
            );
            // Ignore current booking
            conflicts.removeIf(b -> b.getId().equals(booking.getId()));
            if (!conflicts.isEmpty()) {
                throw new SlotUnavailableException("The requested slot is already occupied.");
            }
        }

        booking.setAppointmentDate(request.getNewDate());
        booking.setStartTime(newStart);
        booking.setEndTime(newEnd);

        Booking updated = bookingRepository.save(booking);
        return mapToResponse(updated);
    }

    public BookingDto.BookingResponse mapToResponse(Booking b) {
        BookingDto.BookingResponse res = new BookingDto.BookingResponse();
        res.setId(b.getId());
        res.setBookingReference(b.getBookingReference());
        res.setServiceName(b.getService() != null ? b.getService().getName() : "Haircut");
        res.setHairstyleName(b.getHairstyle() != null ? b.getHairstyle().getName() : "Standard Consultation");
        res.setBarberName(b.getBarber() != null ? b.getBarber().getName() : "Any Available");
        res.setAppointmentDate(b.getAppointmentDate());
        res.setStartTime(b.getStartTime() != null ? b.getStartTime().format(TIME_FMT) : "");
        res.setEndTime(b.getEndTime() != null ? b.getEndTime().format(TIME_FMT) : "");
        res.setTotalAmount(b.getTotalAmount());
        res.setAmountPaid(b.getAmountPaid());
        res.setBalanceDue(Math.max(0, b.getTotalAmount() - b.getAmountPaid()));
        res.setBookingStatus(b.getBookingStatus().name());
        res.setPaymentStatus(b.getPaymentStatus().name());
        res.setPaymentOption(b.getPaymentOption());
        res.setCustomerName(b.getCustomerName());
        res.setCustomerPhone(b.getCustomerPhone());
        res.setCustomerEmail(b.getCustomerEmail());
        return res;
    }
}
