package com.jobauto.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobauto.automation.PortalApplicationHandler;
import com.jobauto.automation.SecurityGateDetector;
import com.jobauto.automation.SeleniumDriverFactory;
import com.jobauto.dto.ApplicationDto;
import com.jobauto.entity.*;
import com.jobauto.enums.ApplicationStatus;
import com.jobauto.enums.NotificationType;
import com.jobauto.exception.BadRequestException;
import com.jobauto.exception.DuplicateApplicationException;
import com.jobauto.exception.ResourceNotFoundException;
import com.jobauto.exception.SecurityGateException;
import com.jobauto.repository.JobApplicationRepository;
import com.jobauto.repository.JobListingRepository;
import com.jobauto.repository.NotificationEventRepository;
import com.jobauto.repository.PortalSessionConfigRepository;
import org.openqa.selenium.WebDriver;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class ApplicationAutomationService {

    private final JobListingRepository jobListingRepository;
    private final JobApplicationRepository jobApplicationRepository;
    private final PortalSessionConfigRepository portalSessionConfigRepository;
    private final NotificationEventRepository notificationEventRepository;
    private final ResumeService resumeService;
    private final JobFilterService jobFilterService;
    private final SeleniumDriverFactory driverFactory;
    private final List<PortalApplicationHandler> handlers;
    private final ObjectMapper objectMapper;
    private final Path screenshotDir;

    public ApplicationAutomationService(
            JobListingRepository jobListingRepository,
            JobApplicationRepository jobApplicationRepository,
            PortalSessionConfigRepository portalSessionConfigRepository,
            NotificationEventRepository notificationEventRepository,
            ResumeService resumeService,
            JobFilterService jobFilterService,
            SeleniumDriverFactory driverFactory,
            List<PortalApplicationHandler> handlers,
            ObjectMapper objectMapper,
            @Value("${app.storage.screenshot-dir:data/screenshots}") String screenshotDir) {
        this.jobListingRepository = jobListingRepository;
        this.jobApplicationRepository = jobApplicationRepository;
        this.portalSessionConfigRepository = portalSessionConfigRepository;
        this.notificationEventRepository = notificationEventRepository;
        this.resumeService = resumeService;
        this.jobFilterService = jobFilterService;
        this.driverFactory = driverFactory;
        this.handlers = handlers;
        this.objectMapper = objectMapper;
        this.screenshotDir = Paths.get(screenshotDir).toAbsolutePath().normalize();
    }

    @Transactional
    public ApplicationDto.JobApplicationResponse prepareApplication(Long jobListingId, boolean headlessOverride) {
        ResumeProfile profile = resumeService.getCurrentVerifiedEntity();
        if (profile.getStoredFilePath() == null || !Files.exists(Paths.get(profile.getStoredFilePath()))) {
            throw new BadRequestException("Original resume PDF file is missing. Please re-upload your PDF resume.");
        }

        JobListing job = jobListingRepository.findById(jobListingId)
                .orElseThrow(() -> new ResourceNotFoundException("Job listing not found: " + jobListingId));
        if (!job.isEligible()) {
            throw new BadRequestException("Cannot apply to an ineligible/rejected job: " + job.getRejectionReason());
        }

        String dedupSignature = jobFilterService.buildDedupKey(job.getCompanyName(), job.getJobTitle());
        if (jobApplicationRepository.existsByJobListingId(job.getId())
                || jobApplicationRepository.existsByDedupSignature(dedupSignature)) {
            throw new DuplicateApplicationException(
                    "Duplicate application prevented: An application for '" + job.getJobTitle()
                            + "' at '" + job.getCompanyName() + "' already exists.");
        }

        JobApplication app = new JobApplication();
        app.setJobListing(job);
        app.setDedupSignature(dedupSignature);
        app.setCompanyName(job.getCompanyName());
        app.setJobTitle(job.getJobTitle());
        app.setJobLocation(job.getJobLocation());
        app.setJobUrl(job.getJobUrl());
        app.setPortal(job.getPortal());
        app.setMatchPercentage(job.getMatchPercentage());
        app.setStatus(ApplicationStatus.IN_PROGRESS);
        app.setApplicationDate(LocalDate.now());
        app = jobApplicationRepository.save(app);

        PortalSessionConfig sessionConfig = portalSessionConfigRepository.findByPortal(job.getPortal()).orElse(null);
        PortalApplicationHandler handler = selectHandler(job);

        WebDriver driver = null;
        try {
            driver = driverFactory.createChromeDriver(sessionConfig, headlessOverride);
            PortalApplicationHandler.PreparationResult prep =
                    handler.prepareApplication(driver, job, profile, screenshotDir);

            app.setPreparedPayloadJson(objectMapper.writeValueAsString(prep.filledFields()));
            app.setStepLogsJson(objectMapper.writeValueAsString(prep.stepLogs()));
            if (prep.screenshotPath() != null) {
                app.setPreSubmitScreenshotPath(prep.screenshotPath().getFileName().toString());
            }
            app.setStatus(ApplicationStatus.AWAITING_APPROVAL);
            app.setErrorMessage(null);
            app = jobApplicationRepository.save(app);

            createNotification(NotificationType.APPROVAL_REQUIRED,
                    "Approval Required: " + job.getJobTitle(),
                    "Prepared application for " + job.getCompanyName() + " (" + job.getMatchPercentage()
                            + "% match). Review details and approve final submission.",
                    app.getId());

        } catch (SecurityGateException gateEx) {
            app.setStatus("LOGIN_REQUIRED".equals(gateEx.getGateType())
                    ? ApplicationStatus.AWAITING_USER_LOGIN
                    : ApplicationStatus.PAUSED_SECURITY_GATE);
            app.setErrorMessage(gateEx.getMessage());
            app.setStepLogsJson(toJsonQuietly(List.of(gateEx.getMessage())));
            app = jobApplicationRepository.save(app);

            createNotification(NotificationType.SECURITY_GATE,
                    "Manual Verification Required",
                    gateEx.getMessage(),
                    app.getId());
        } catch (Exception ex) {
            app.setStatus(ApplicationStatus.FAILED);
            app.setErrorMessage("Preparation error: " + ex.getMessage());
            app.setStepLogsJson(toJsonQuietly(List.of("Error during Selenium preparation: " + ex.getMessage())));
            app = jobApplicationRepository.save(app);
        } finally {
            if (driver != null) {
                try {
                    driver.quit();
                } catch (Exception ignored) {}
            }
        }

        return toResponse(app);
    }

    @Transactional
    public ApplicationDto.JobApplicationResponse approveAndSubmit(Long applicationId, boolean headlessOverride) {
        JobApplication app = jobApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found: " + applicationId));

        if (app.getStatus() == ApplicationStatus.SUBMITTED && app.isPortalConfirmed()) {
            throw new DuplicateApplicationException("This application has already been submitted and confirmed.");
        }
        if (app.getStatus() == ApplicationStatus.REJECTED) {
            throw new BadRequestException("Cannot submit a rejected application.");
        }

        ResumeProfile profile = resumeService.getCurrentVerifiedEntity();
        JobListing job = app.getJobListing();
        PortalSessionConfig sessionConfig = portalSessionConfigRepository.findByPortal(job.getPortal()).orElse(null);
        PortalApplicationHandler handler = selectHandler(job);

        app.setApprovedByUser(true);
        app.setApprovedAt(Instant.now());

        WebDriver driver = null;
        try {
            driver = driverFactory.createChromeDriver(sessionConfig, headlessOverride);
            PortalApplicationHandler.SubmissionResult subResult =
                    handler.submitAfterApproval(driver, job, profile, screenshotDir);

            List<String> combinedLogs = new ArrayList<>(parseList(app.getStepLogsJson()));
            combinedLogs.addAll(subResult.stepLogs());
            app.setStepLogsJson(toJsonQuietly(combinedLogs));
            app.setPortalConfirmationText(subResult.confirmationText());

            if (subResult.confirmed()) {
                app.setPortalConfirmed(true);
                app.setStatus(ApplicationStatus.SUBMITTED);
                app.setSubmittedAt(Instant.now());
                app.setErrorMessage(null);
                createNotification(NotificationType.SUBMISSION_CONFIRMED,
                        "Application Submitted: " + app.getCompanyName(),
                        "Portal confirmed submission for " + app.getJobTitle() + ": " + subResult.confirmationText(),
                        app.getId());
            } else {
                app.setPortalConfirmed(false);
                app.setStatus(ApplicationStatus.SUBMISSION_UNCONFIRMED);
                app.setErrorMessage(subResult.confirmationText());
            }
        } catch (SecurityGateException gateEx) {
            app.setStatus(ApplicationStatus.PAUSED_SECURITY_GATE);
            app.setErrorMessage(gateEx.getMessage());
            createNotification(NotificationType.SECURITY_GATE, "Security Gate During Submission", gateEx.getMessage(), app.getId());
        } catch (Exception ex) {
            app.setStatus(ApplicationStatus.FAILED);
            app.setErrorMessage("Submission failed: " + ex.getMessage());
        } finally {
            if (driver != null) {
                try {
                    driver.quit();
                } catch (Exception ignored) {}
            }
        }

        return toResponse(jobApplicationRepository.save(app));
    }

    @Transactional
    public ApplicationDto.JobApplicationResponse rejectApplication(Long applicationId, String reason) {
        JobApplication app = jobApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found: " + applicationId));
        if (app.getStatus() == ApplicationStatus.SUBMITTED) {
            throw new BadRequestException("Cannot reject an already submitted application.");
        }
        app.setStatus(ApplicationStatus.REJECTED);
        app.setErrorMessage(reason != null && !reason.isBlank() ? "Rejected by user: " + reason : "Rejected by user before submission.");
        return toResponse(jobApplicationRepository.save(app));
    }

    @Transactional(readOnly = true)
    public List<ApplicationDto.JobApplicationResponse> listApplications(ApplicationStatus status) {
        List<JobApplication> apps = status == null
                ? jobApplicationRepository.findAllByOrderByUpdatedAtDesc()
                : jobApplicationRepository.findByStatusOrderByUpdatedAtDesc(status);
        return apps.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public Path resolveScreenshotPath(String fileName) {
        String safe = Paths.get(fileName).getFileName().toString();
        Path resolved = screenshotDir.resolve(safe).normalize();
        if (!resolved.startsWith(screenshotDir) || !Files.exists(resolved)) {
            throw new ResourceNotFoundException("Screenshot not found.");
        }
        return resolved;
    }

    private PortalApplicationHandler selectHandler(JobListing job) {
        return handlers.stream()
                .filter(h -> h.supports(job))
                .findFirst()
                .orElseThrow(() -> new BadRequestException("No Selenium handler configured for portal " + job.getPortal()));
    }

    private void createNotification(NotificationType type, String title, String message, Long applicationId) {
        NotificationEvent event = new NotificationEvent();
        event.setType(type);
        event.setTitle(title);
        event.setMessage(message);
        event.setApplicationId(applicationId);
        notificationEventRepository.save(event);
    }

    private String toJsonQuietly(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "[]";
        }
    }

    private List<String> parseList(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    private Map<String, Object> parseMap(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }

    public ApplicationDto.JobApplicationResponse toResponse(JobApplication a) {
        ApplicationDto.JobApplicationResponse resp = new ApplicationDto.JobApplicationResponse();
        resp.setId(a.getId());
        resp.setJobListingId(a.getJobListing().getId());
        resp.setCompanyName(a.getCompanyName());
        resp.setJobTitle(a.getJobTitle());
        resp.setJobLocation(a.getJobLocation());
        resp.setJobUrl(a.getJobUrl());
        resp.setPortal(a.getPortal());
        resp.setPortalDisplayName(a.getPortal().getDisplayName());
        resp.setMatchPercentage(a.getMatchPercentage());
        resp.setStatus(a.getStatus());
        resp.setApprovedByUser(a.isApprovedByUser());
        resp.setApprovedAt(a.getApprovedAt());
        resp.setPortalConfirmed(a.isPortalConfirmed());
        resp.setPortalConfirmationText(a.getPortalConfirmationText());
        resp.setPreparedPayload(parseMap(a.getPreparedPayloadJson()));
        if (a.getPreSubmitScreenshotPath() != null && !a.getPreSubmitScreenshotPath().isBlank()) {
            resp.setPreSubmitScreenshotUrl("/api/applications/screenshots/" + a.getPreSubmitScreenshotPath());
        }
        resp.setStepLogs(parseList(a.getStepLogsJson()));
        resp.setErrorMessage(a.getErrorMessage());
        resp.setApplicationDate(a.getApplicationDate());
        resp.setSubmittedAt(a.getSubmittedAt());
        resp.setUpdatedAt(a.getUpdatedAt());
        return resp;
    }
}
