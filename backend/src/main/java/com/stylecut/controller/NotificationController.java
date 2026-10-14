package com.stylecut.controller;

import com.stylecut.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @PostMapping("/whatsapp/retry/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<String> retryWhatsAppNotification(@PathVariable Long id) {
        notificationService.retryNotification(id);
        return ResponseEntity.ok("Retry queued successfully.");
    }
}
