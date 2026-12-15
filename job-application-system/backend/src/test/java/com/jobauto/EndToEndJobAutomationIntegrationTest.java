package com.jobauto;

import com.jobauto.discovery.DiscoveredJobCandidate;
import com.jobauto.dto.ApplicationDto;
import com.jobauto.dto.AuthDto;
import com.jobauto.dto.AutomationDto;
import com.jobauto.dto.JobDto;
import com.jobauto.dto.ResumeDto;
import com.jobauto.entity.ResumeProfile;
import com.jobauto.enums.ApplicationStatus;
import com.jobauto.enums.JobPortal;
import com.jobauto.exception.DuplicateApplicationException;
import com.jobauto.repository.ResumeProfileRepository;
import com.jobauto.service.ApplicationAutomationService;
import com.jobauto.service.JobDiscoveryService;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.io.ByteArrayOutputStream;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class EndToEndJobAutomationIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private JobDiscoveryService jobDiscoveryService;

    @Autowired
    private ApplicationAutomationService automationService;

    @Autowired
    private ResumeProfileRepository resumeProfileRepository;

    @Test
    void fullPipelineResumeUploadFilterMatchSeleniumPrepareApproveAndSubmit() throws Exception {
        String baseUrl = "http://localhost:" + port;

        // 1. Register user and obtain JWT
        AuthDto.RegisterRequest reg = new AuthDto.RegisterRequest();
        reg.setFullName("Karthikeyan M");
        reg.setEmail("e2e.candidate@example.com");
        reg.setPassword("TestPassword123");
        ResponseEntity<AuthDto.AuthResponse> authResp =
                restTemplate.postForEntity(baseUrl + "/api/auth/register", reg, AuthDto.AuthResponse.class);
        assertEquals(HttpStatus.OK, authResp.getStatusCode());
        String jwt = authResp.getBody().getToken();

        HttpHeaders authHeaders = new HttpHeaders();
        authHeaders.setBearerAuth(jwt);

        // 2. Upload real PDF Resume
        byte[] pdfBytes = createResumePdf();
        HttpHeaders multipartHeaders = new HttpHeaders();
        multipartHeaders.setBearerAuth(jwt);
        multipartHeaders.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new ByteArrayResource(pdfBytes) {
            @Override
            public String getFilename() {
                return "karthikeyan_resume.pdf";
            }
        });

        ResponseEntity<ResumeDto.ResumeProfileResponse> uploadResp = restTemplate.postForEntity(
                baseUrl + "/api/resume/upload",
                new HttpEntity<>(body, multipartHeaders),
                ResumeDto.ResumeProfileResponse.class);
        assertEquals(HttpStatus.OK, uploadResp.getStatusCode());
        assertNotNull(uploadResp.getBody());
        assertFalse(uploadResp.getBody().isVerified());
        assertTrue(uploadResp.getBody().isHasResumePdf());

        // 3. Verify extracted resume details
        ResumeDto.ResumeVerificationRequest verifyReq = new ResumeDto.ResumeVerificationRequest();
        verifyReq.setFullName("Karthikeyan M");
        verifyReq.setEmail("e2e.candidate@example.com");
        verifyReq.setCountryCode("+91");
        verifyReq.setMobileNumber("9876543210");
        verifyReq.setGender("Male");
        verifyReq.setCurrentCity("Salem");
        verifyReq.setCurrentLocality("Fairlands");
        verifyReq.setEducation("B.Tech");
        verifyReq.setSpecialization("Artificial Intelligence and Data Science");
        verifyReq.setCollegeName("Velalar College of Engineering and Technology");
        verifyReq.setGraduationYear(2026);
        verifyReq.setExperienceLabel("Fresher");
        verifyReq.setExperienceYears(0.0);
        verifyReq.setTechnicalSkills("Java, SQL, OOPs, Python basics");
        verifyReq.setProjects("Java SQL Automated Tracker");

        HttpHeaders jsonHeaders = new HttpHeaders();
        jsonHeaders.setBearerAuth(jwt);
        jsonHeaders.setContentType(MediaType.APPLICATION_JSON);

        ResponseEntity<ResumeDto.ResumeProfileResponse> verifyResp = restTemplate.exchange(
                baseUrl + "/api/resume/verify",
                HttpMethod.PUT,
                new HttpEntity<>(verifyReq, jsonHeaders),
                ResumeDto.ResumeProfileResponse.class);
        assertEquals(HttpStatus.OK, verifyResp.getStatusCode());
        assertTrue(verifyResp.getBody().isVerified());

        // 4. Ingest jobs targeting the live local mock-portal on random test port + duplicate + ineligible job
        ResumeProfile profile = resumeProfileRepository.findTopByOrderByUpdatedAtDesc().orElseThrow();
        List<DiscoveredJobCandidate> candidates = List.of(
                new DiscoveredJobCandidate(
                        JobPortal.NAUKRI, "SANDBOX-NAUKRI-101", "Zoho Corp Tech Campus",
                        "Java Developer - Fresher", "Chennai, Tamil Nadu",
                        baseUrl + "/mock-portal.html?jobId=SANDBOX-NAUKRI-101&portal=NAUKRI",
                        "2026 B.Tech graduates with Java, SQL, OOPs, Python. 0-1 years.",
                        "Java, SQL, OOPs, Python", 0.0, 1.0, "B.Tech / B.E", "2026", false
                ),
                new DiscoveredJobCandidate(
                        JobPortal.INDEED, "SANDBOX-DUP-101", "Zoho Corp Tech Campus",
                        "Java Developer - Fresher", "Chennai",
                        baseUrl + "/mock-portal.html?jobId=SANDBOX-DUP-101",
                        "Duplicate listing", "Java, SQL, OOPs", 0.0, 1.0, "B.Tech", "2026", false
                ),
                new DiscoveredJobCandidate(
                        JobPortal.LINKEDIN, "SANDBOX-REJ-201", "SeniorSystems",
                        "Senior Java Architect", "Bengaluru",
                        baseUrl + "/mock-portal.html?jobId=SANDBOX-REJ-201",
                        "8+ years experience mandatory", "Java", 8.0, 10.0, "B.Tech", null, false
                )
        );
        JobDto.DiscoveryRunResponse discoveryResp = jobDiscoveryService.ingestCandidates(candidates, profile, List.of());
        assertEquals(2, discoveryResp.getNewlySaved());
        assertEquals(1, discoveryResp.getEligibleCount());
        assertEquals(1, discoveryResp.getRejectedCount());
        assertEquals(1, discoveryResp.getDuplicatesPrevented());

        // Fetch eligible jobs
        ResponseEntity<JobDto.JobListingResponse[]> jobsResp = restTemplate.exchange(
                baseUrl + "/api/jobs?status=ELIGIBLE",
                HttpMethod.GET,
                new HttpEntity<>(authHeaders),
                JobDto.JobListingResponse[].class);
        assertEquals(HttpStatus.OK, jobsResp.getStatusCode());
        assertEquals(1, jobsResp.getBody().length);
        Long eligibleJobId = jobsResp.getBody()[0].getId();
        assertTrue(jobsResp.getBody()[0].getMatchPercentage() >= 80.0);

        // 5. Run real Headless Chrome Selenium preparation -> MUST pause BEFORE final submission!
        ApplicationDto.JobApplicationResponse prepared = automationService.prepareApplication(eligibleJobId, true);
        assertEquals(ApplicationStatus.AWAITING_APPROVAL, prepared.getStatus());
        assertFalse(prepared.isApprovedByUser());
        assertFalse(prepared.isPortalConfirmed());
        assertNotNull(prepared.getPreSubmitScreenshotUrl());
        assertEquals("Karthikeyan M", prepared.getPreparedPayload().get("fullName"));
        assertEquals(Boolean.TRUE, prepared.getPreparedPayload().get("resumePdfUploaded"));

        // 6. Verify duplicate application prevention
        assertThrows(DuplicateApplicationException.class, () -> automationService.prepareApplication(eligibleJobId, true));

        // 7. Approve & Submit via REST API -> Selenium submits and verifies portal confirmation banner
        ApplicationDto.ApproveSubmissionRequest approveReq = new ApplicationDto.ApproveSubmissionRequest();
        approveReq.setHeadless(true);
        ResponseEntity<ApplicationDto.JobApplicationResponse> submitResp = restTemplate.exchange(
                baseUrl + "/api/applications/" + prepared.getId() + "/approve-submit",
                HttpMethod.POST,
                new HttpEntity<>(approveReq, jsonHeaders),
                ApplicationDto.JobApplicationResponse.class);
        assertEquals(HttpStatus.OK, submitResp.getStatusCode());
        assertEquals(ApplicationStatus.SUBMITTED, submitResp.getBody().getStatus());
        assertTrue(submitResp.getBody().isApprovedByUser());
        assertTrue(submitResp.getBody().isPortalConfirmed());
        assertTrue(submitResp.getBody().getPortalConfirmationText().contains("CONF-"));

        // 8. Verify Dashboard summary metrics
        ResponseEntity<AutomationDto.DashboardSummaryResponse> summaryResp = restTemplate.exchange(
                baseUrl + "/api/dashboard/summary",
                HttpMethod.GET,
                new HttpEntity<>(authHeaders),
                AutomationDto.DashboardSummaryResponse.class);
        assertEquals(HttpStatus.OK, summaryResp.getStatusCode());
        AutomationDto.DashboardSummaryResponse summary = summaryResp.getBody();
        assertEquals(2, summary.getTotalJobsDiscovered());
        assertEquals(1, summary.getEligibleJobs());
        assertEquals(1, summary.getApplicationsSubmitted());
        assertEquals(1, summary.getDuplicateJobsPrevented());
        assertTrue(summary.isResumeVerified());
    }

    private byte[] createResumePdf() throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
                cs.setLeading(16f);
                cs.newLineAtOffset(50, 740);
                String[] lines = {
                        "Karthikeyan M",
                        "e2e.candidate@example.com | +91 9876543210 | Salem",
                        "EDUCATION",
                        "B.Tech Artificial Intelligence and Data Science",
                        "Velalar College of Engineering and Technology",
                        "Graduation: 2026",
                        "TECHNICAL SKILLS",
                        "Java, SQL, OOPs, Python basics",
                        "PROJECTS",
                        "Java SQL Automated Tracker"
                };
                for (String line : lines) {
                    cs.showText(line);
                    cs.newLine();
                }
                cs.endText();
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
}
