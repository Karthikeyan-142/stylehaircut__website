package com.stylecut.controller;

import com.stylecut.dto.AuthDto;
import com.stylecut.dto.BookingDto;
import com.stylecut.entity.User;
import com.stylecut.security.UserPrincipal;
import com.stylecut.service.AuthService;
import com.stylecut.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {

    private final BookingService bookingService;
    private final AuthService authService;

    public CustomerController(BookingService bookingService, AuthService authService) {
        this.bookingService = bookingService;
        this.authService = authService;
    }

    @GetMapping("/profile")
    public ResponseEntity<User> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(authService.getProfile(principal.getId()));
    }

    @PutMapping("/profile")
    public ResponseEntity<User> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody AuthDto.ProfileUpdateRequest request) {
        return ResponseEntity.ok(authService.updateProfile(principal.getId(), request));
    }

    @GetMapping("/bookings")
    public ResponseEntity<List<BookingDto.BookingResponse>> getMyBookings(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(bookingService.getCustomerBookings(principal.getId()));
    }

    @GetMapping("/bookings/{id}")
    public ResponseEntity<BookingDto.BookingResponse> getBookingById(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(bookingService.getBookingById(id, principal.getId(), false));
    }

    @PostMapping("/bookings/{id}/cancel")
    public ResponseEntity<BookingDto.BookingResponse> cancelBooking(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) BookingDto.CancelRequest request) {
        String reason = (request != null) ? request.getReason() : "Customer cancellation request";
        return ResponseEntity.ok(bookingService.cancelBooking(id, principal.getId(), false, reason));
    }

    @PostMapping("/bookings/{id}/reschedule")
    public ResponseEntity<BookingDto.BookingResponse> rescheduleBooking(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody BookingDto.RescheduleRequest request) {
        return ResponseEntity.ok(bookingService.rescheduleBooking(id, principal.getId(), false, request));
    }
}
