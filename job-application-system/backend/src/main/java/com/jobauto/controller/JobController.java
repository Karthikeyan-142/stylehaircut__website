package com.jobauto.controller;

import com.jobauto.dto.JobDto;
import com.jobauto.enums.JobFilterStatus;
import com.jobauto.service.JobDiscoveryService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/jobs")
public class JobController {

    private final JobDiscoveryService jobDiscoveryService;

    public JobController(JobDiscoveryService jobDiscoveryService) {
        this.jobDiscoveryService = jobDiscoveryService;
    }

    @PostMapping("/discover")
    public ResponseEntity<JobDto.DiscoveryRunResponse> discoverJobs(
            @RequestBody(required = false) JobDto.JobDiscoveryRequest request) {
        return ResponseEntity.ok(jobDiscoveryService.runDiscovery(request));
    }

    @PostMapping("/import-url")
    public ResponseEntity<JobDto.JobListingResponse> importJobUrl(
            @Valid @RequestBody JobDto.ImportJobUrlRequest request) {
        return ResponseEntity.ok(jobDiscoveryService.importJobFromUrl(request));
    }

    @PostMapping("/rematch")
    public ResponseEntity<Map<String, Object>> rematchAll() {
        int updated = jobDiscoveryService.rematchEligibleJobs();
        return ResponseEntity.ok(Map.of("rematchedJobs", updated));
    }

    @GetMapping
    public ResponseEntity<List<JobDto.JobListingResponse>> listJobs(
            @RequestParam(value = "status", required = false) JobFilterStatus status) {
        return ResponseEntity.ok(jobDiscoveryService.listJobs(status));
    }
}
