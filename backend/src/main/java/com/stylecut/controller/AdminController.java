package com.stylecut.controller;

import com.stylecut.dto.AdminDto;
import com.stylecut.dto.BookingDto;
import com.stylecut.dto.NotificationDto;
import com.stylecut.entity.Barber;
import com.stylecut.entity.Hairstyle;
import com.stylecut.entity.PaymentTransaction;
import com.stylecut.entity.SalonService;
import com.stylecut.service.AdminService;
import com.stylecut.service.CatalogService;
import com.stylecut.service.NotificationService;
import com.stylecut.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final CatalogService catalogService;
    private final PaymentService paymentService;
    private final NotificationService notificationService;

    public AdminController(
            AdminService adminService,
            CatalogService catalogService,
            PaymentService paymentService,
            NotificationService notificationService) {
        this.adminService = adminService;
        this.catalogService = catalogService;
        this.paymentService = paymentService;
        this.notificationService = notificationService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDto.AdminDashboardStatsDto> getDashboardStats() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    @GetMapping("/bookings")
    public ResponseEntity<List<BookingDto.BookingResponse>> getAllBookings() {
        return ResponseEntity.ok(adminService.getAllBookings());
    }

    @PutMapping("/bookings/{id}/status")
    public ResponseEntity<BookingDto.BookingResponse> updateBookingStatus(
            @PathVariable Long id,
            @RequestBody AdminDto.BookingStatusUpdateDto dto) {
        return ResponseEntity.ok(adminService.updateBookingStatus(id, dto.getStatus()));
    }

    @PutMapping("/bookings/{id}/payment")
    public ResponseEntity<BookingDto.BookingResponse> updateBookingPayment(
            @PathVariable Long id,
            @RequestBody AdminDto.BookingPaymentUpdateDto dto) {
        return ResponseEntity.ok(adminService.updateBookingPayment(id, dto.getPaymentStatus()));
    }

    @GetMapping("/payments")
    public ResponseEntity<List<PaymentTransaction>> getAllPayments() {
        return ResponseEntity.ok(paymentService.getAllPayments());
    }

    @PutMapping("/services/{id}")
    public ResponseEntity<SalonService> updateService(
            @PathVariable Long id,
            @RequestBody AdminDto.ServiceUpdateDto dto) {
        return ResponseEntity.ok(catalogService.updateService(id, dto));
    }

    @PutMapping("/hairstyles/{id}/toggle")
    public ResponseEntity<Hairstyle> toggleHairstyleActive(@PathVariable Long id) {
        return ResponseEntity.ok(catalogService.toggleHairstyleActive(id));
    }

    @GetMapping("/barbers")
    public ResponseEntity<List<Barber>> getAllBarbers() {
        return ResponseEntity.ok(catalogService.getAllBarbers());
    }

    @PostMapping("/barbers")
    public ResponseEntity<Barber> createBarber(@RequestBody AdminDto.BarberCreateDto dto) {
        return ResponseEntity.status(201).body(catalogService.createBarber(dto));
    }

    @PutMapping("/barbers/{id}")
    public ResponseEntity<Barber> updateBarber(
            @PathVariable Long id,
            @RequestBody AdminDto.BarberUpdateDto dto) {
        return ResponseEntity.ok(catalogService.updateBarber(id, dto));
    }

    @DeleteMapping("/barbers/{id}")
    public ResponseEntity<Void> deleteBarber(@PathVariable Long id) {
        catalogService.deleteBarber(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/notifications")
    public ResponseEntity<List<NotificationDto.NotificationLogDto>> getNotificationLogs() {
        return ResponseEntity.ok(notificationService.getAllLogs());
    }

    @DeleteMapping("/bookings/{id}")
    public ResponseEntity<Void> deleteBooking(@PathVariable Long id) {
        adminService.deleteBooking(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/bookings/clear")
    public ResponseEntity<Void> clearAllBookings() {
        adminService.clearAllBookings();
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/notifications/clear")
    public ResponseEntity<Void> clearAllNotifications() {
        adminService.clearAllNotificationLogs();
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/data/clear")
    public ResponseEntity<Void> clearAllData() {
        adminService.clearAllData();
        return ResponseEntity.noContent().build();
    }
}
