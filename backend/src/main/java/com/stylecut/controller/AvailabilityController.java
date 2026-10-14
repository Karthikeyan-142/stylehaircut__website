package com.stylecut.controller;

import com.stylecut.dto.BookingDto;
import com.stylecut.service.AvailabilityService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/availability")
public class AvailabilityController {

    private final AvailabilityService availabilityService;

    public AvailabilityController(AvailabilityService availabilityService) {
        this.availabilityService = availabilityService;
    }

    @GetMapping
    public ResponseEntity<BookingDto.AvailabilityResponse> getSlots(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long barberId,
            @RequestParam(required = false) Long serviceId) {
        return ResponseEntity.ok(availabilityService.getAvailableSlots(date, barberId, serviceId));
    }
}
