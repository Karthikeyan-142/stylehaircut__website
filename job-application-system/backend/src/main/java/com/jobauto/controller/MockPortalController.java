package com.jobauto.controller;

import com.jobauto.discovery.DiscoveredJobCandidate;
import com.jobauto.discovery.LocalSandboxPortalAdapter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;
import java.util.UUID;

/**
 * Local portal endpoint used to test end-to-end Selenium form filling, PDF upload,
 * human pre-submit pause, and verified submission confirmation safely on localhost.
 */
@RestController
@RequestMapping("/api/mock-portal")
public class MockPortalController {

    private final LocalSandboxPortalAdapter sandboxAdapter;
    private final String baseUrl;

    public MockPortalController(LocalSandboxPortalAdapter sandboxAdapter,
                                @Value("${app.base-url:http://localhost:8086}") String baseUrl) {
        this.sandboxAdapter = sandboxAdapter;
        this.baseUrl = baseUrl;
    }

    @GetMapping("/jobs/{jobId}")
    public ResponseEntity<Map<String, Object>> getMockJob(@PathVariable String jobId) {
        DiscoveredJobCandidate found = sandboxAdapter.getCatalogJobs(baseUrl).stream()
                .filter(j -> jobId.equalsIgnoreCase(j.externalJobId()))
                .findFirst()
                .orElse(sandboxAdapter.getCatalogJobs(baseUrl).get(0));

        return ResponseEntity.ok(Map.of(
                "jobId", found.externalJobId(),
                "portal", found.portal().getDisplayName(),
                "companyName", found.companyName(),
                "jobTitle", found.jobTitle(),
                "jobLocation", found.jobLocation(),
                "description", found.description(),
                "requiredSkills", found.requiredSkills() != null ? found.requiredSkills() : ""
        ));
    }

    @PostMapping(value = "/submit", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> submitMockApplication(
            @RequestParam("jobId") String jobId,
            @RequestParam("fullName") String fullName,
            @RequestParam("email") String email,
            @RequestParam("mobileNumber") String mobileNumber,
            @RequestParam("countryCode") String countryCode,
            @RequestParam("gender") String gender,
            @RequestParam("currentCity") String currentCity,
            @RequestParam(value = "locality", required = false) String locality,
            @RequestParam("experience") String experience,
            @RequestParam("highestQualification") String highestQualification,
            @RequestParam("specialization") String specialization,
            @RequestParam("resumeFile") MultipartFile resumeFile) {

        if (resumeFile == null || resumeFile.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "confirmed", false,
                    "message", "Resume PDF upload is mandatory."
            ));
        }
        String confirmationId = "CONF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return ResponseEntity.ok(Map.of(
                "confirmed", true,
                "confirmationId", confirmationId,
                "jobId", jobId,
                "applicant", fullName,
                "resumeFileName", resumeFile.getOriginalFilename() != null ? resumeFile.getOriginalFilename() : "resume.pdf",
                "message", "Application Submitted Successfully! Reference ID: " + confirmationId
        ));
    }
}
