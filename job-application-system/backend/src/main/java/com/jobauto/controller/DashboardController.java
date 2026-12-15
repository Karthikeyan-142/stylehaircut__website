package com.jobauto.controller;

import com.jobauto.dto.AutomationDto;
import com.jobauto.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public ResponseEntity<AutomationDto.DashboardSummaryResponse> getSummary() {
        return ResponseEntity.ok(dashboardService.getSummary());
    }

    @PostMapping("/notifications/mark-read")
    public ResponseEntity<Map<String, Object>> markAllRead() {
        dashboardService.markAllNotificationsRead();
        return ResponseEntity.ok(Map.of("markedRead", true));
    }
}
