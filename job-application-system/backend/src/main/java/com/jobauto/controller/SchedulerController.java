package com.jobauto.controller;

import com.jobauto.dto.AutomationDto;
import com.jobauto.service.SchedulerService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/scheduler")
public class SchedulerController {

    private final SchedulerService schedulerService;

    public SchedulerController(SchedulerService schedulerService) {
        this.schedulerService = schedulerService;
    }

    @GetMapping
    public ResponseEntity<AutomationDto.ScheduleConfigDto> getConfig() {
        return ResponseEntity.ok(schedulerService.getScheduleDto());
    }

    @PutMapping
    public ResponseEntity<AutomationDto.ScheduleConfigDto> updateConfig(
            @Valid @RequestBody AutomationDto.ScheduleConfigDto request) {
        return ResponseEntity.ok(schedulerService.updateSchedule(request));
    }

    @PostMapping("/run-now")
    public ResponseEntity<AutomationDto.RunLogItem> runNow(
            @RequestParam(value = "headless", required = false, defaultValue = "false") boolean headless) {
        return ResponseEntity.ok(schedulerService.runPipeline("MANUAL", headless));
    }
}
