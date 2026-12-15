package com.stylecut.repository;

import com.stylecut.entity.Booking;
import com.stylecut.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    Optional<Booking> findByBookingReference(String bookingReference);

    List<Booking> findByCustomerIdOrderByAppointmentDateDescStartTimeDesc(Long customerId);

    List<Booking> findByAppointmentDate(LocalDate appointmentDate);

    List<Booking> findByAppointmentDateAndBarberId(LocalDate appointmentDate, Long barberId);

    /**
     * Prevents overlapping bookings for the same barber on the same date.
     * Excludes CANCELLED bookings.
     */
    @Query("""
        SELECT b FROM Booking b 
        WHERE b.barber.id = :barberId 
          AND b.appointmentDate = :appointmentDate 
          AND b.bookingStatus <> 'CANCELLED' 
          AND ((b.startTime < :endTime AND b.endTime > :startTime))
    """)
    List<Booking> findOverlappingBookings(
        @Param("barberId") Long barberId,
        @Param("appointmentDate") LocalDate appointmentDate,
        @Param("startTime") LocalTime startTime,
        @Param("endTime") LocalTime endTime
    );

    long countByBookingStatus(BookingStatus status);

    long countByAppointmentDate(LocalDate date);

    @Query("SELECT COALESCE(SUM(b.amountPaid), 0) FROM Booking b WHERE b.paymentStatus = 'PAID'")
    long calculateTotalRevenue();

    @Query("SELECT COALESCE(SUM(b.amountPaid), 0) FROM Booking b WHERE b.paymentStatus = 'PAID' AND b.appointmentDate = :date")
    long calculateDailyRevenue(@Param("date") LocalDate date);

    @Query("SELECT COALESCE(SUM(b.amountPaid), 0) FROM Booking b WHERE b.paymentStatus = 'PAID' AND b.appointmentDate >= :startDate AND b.appointmentDate <= :endDate")
    long calculatePeriodRevenue(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);
}
