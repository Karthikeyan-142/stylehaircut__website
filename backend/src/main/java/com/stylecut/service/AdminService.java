package com.stylecut.service;

import com.stylecut.dto.AdminDto;
import com.stylecut.dto.BookingDto;
import com.stylecut.entity.Booking;
import com.stylecut.enums.BookingStatus;
import com.stylecut.enums.NotificationStatus;
import com.stylecut.enums.PaymentStatus;
import com.stylecut.exception.ResourceNotFoundException;
import com.stylecut.repository.BookingRepository;
import com.stylecut.repository.NotificationLogRepository;
import com.stylecut.repository.PaymentRepository;
import com.stylecut.repository.RefundRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final NotificationLogRepository notificationLogRepository;
    private final BookingService bookingService;

    public AdminService(
            BookingRepository bookingRepository,
            PaymentRepository paymentRepository,
            RefundRepository refundRepository,
            NotificationLogRepository notificationLogRepository,
            BookingService bookingService) {
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.notificationLogRepository = notificationLogRepository;
        this.bookingService = bookingService;
    }

    @Transactional(readOnly = true)
    public AdminDto.AdminDashboardStatsDto getDashboardStats() {
        AdminDto.AdminDashboardStatsDto stats = new AdminDto.AdminDashboardStatsDto();
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));

        stats.setTotalBookings(bookingRepository.count());
        stats.setTodayAppointments(bookingRepository.countByAppointmentDate(today));
        stats.setCompletedAppointments(bookingRepository.countByBookingStatus(BookingStatus.COMPLETED));
        stats.setCancelledAppointments(bookingRepository.countByBookingStatus(BookingStatus.CANCELLED));
        stats.setUpcomingAppointments(bookingRepository.countByBookingStatus(BookingStatus.CONFIRMED));

        stats.setTotalRevenue(bookingRepository.calculateTotalRevenue());
        stats.setPendingPayments(paymentRepository.countByStatus(PaymentStatus.PENDING) + paymentRepository.countByStatus(PaymentStatus.CREATED));
        stats.setFailedPayments(paymentRepository.countByStatus(PaymentStatus.FAILED));
        stats.setTotalRefunds(refundRepository.calculateTotalRefundsMinor() / 100L); // Convert to INR

        stats.setNotificationsSent(notificationLogRepository.countByDeliveryStatus(NotificationStatus.DELIVERED));

        return stats;
    }

    @Transactional(readOnly = true)
    public List<BookingDto.BookingResponse> getAllBookings() {
        return bookingRepository.findAll().stream()
                .map(bookingService::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public BookingDto.BookingResponse updateBookingStatus(Long bookingId, String newStatus) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));

        BookingStatus status = BookingStatus.valueOf(newStatus.toUpperCase());
        booking.setBookingStatus(status);
        if (status == BookingStatus.COMPLETED && booking.getPaymentStatus() == PaymentStatus.PENDING) {
            // Front-desk marked completed, paid at salon
            booking.setPaymentStatus(PaymentStatus.PAID);
            booking.setAmountPaid(booking.getTotalAmount());
        }

        Booking updated = bookingRepository.save(booking);
        return bookingService.mapToResponse(updated);
    }
}
