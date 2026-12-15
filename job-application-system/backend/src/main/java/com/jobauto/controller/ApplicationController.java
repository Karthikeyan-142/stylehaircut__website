package com.jobauto.controller;

import com.jobauto.dto.ApplicationDto;
import com.jobauto.enums.ApplicationStatus;
import com.jobauto.service.ApplicationAutomationService;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.file.Path;
import java.util.List;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

    private final ApplicationAutomationService automationService;

    public ApplicationController(ApplicationAutomationService automationService) {
        this.automationService = automationService;
    }

    @GetMapping
    public ResponseEntity<List<ApplicationDto.JobApplicationResponse>> listApplications(
            @RequestParam(value = "status", required = false) ApplicationStatus status) {
        return ResponseEntity.ok(automationService.listApplications(status));
    }

    @PostMapping("/prepare/{jobListingId}")
    public ResponseEntity<ApplicationDto.JobApplicationResponse> prepareApplication(
            @PathVariable Long jobListingId,
            @RequestParam(value = "headless", required = false, defaultValue = "false") boolean headless) {
        return ResponseEntity.ok(automationService.prepareApplication(jobListingId, headless));
    }

    @PostMapping("/{applicationId}/approve-submit")
    public ResponseEntity<ApplicationDto.JobApplicationResponse> approveAndSubmit(
            @PathVariable Long applicationId,
            @RequestBody(required = false) ApplicationDto.ApproveSubmissionRequest request) {
        boolean headless = request != null && Boolean.TRUE.equals(request.getHeadless());
        return ResponseEntity.ok(automationService.approveAndSubmit(applicationId, headless));
    }

    @PostMapping("/{applicationId}/reject")
    public ResponseEntity<ApplicationDto.JobApplicationResponse> rejectApplication(
            @PathVariable Long applicationId,
            @RequestBody(required = false) ApplicationDto.RejectApplicationRequest request) {
        String reason = request != null ? request.getReason() : null;
        return ResponseEntity.ok(automationService.rejectApplication(applicationId, reason));
    }

    @GetMapping("/screenshots/{fileName}")
    public ResponseEntity<Resource> getScreenshot(@PathVariable String fileName) throws Exception {
        Path path = automationService.resolveScreenshotPath(fileName);
        Resource resource = new UrlResource(path.toUri());
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .body(resource);
    }
}
