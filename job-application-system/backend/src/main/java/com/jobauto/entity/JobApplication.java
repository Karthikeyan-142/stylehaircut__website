package com.jobauto.entity;

import com.jobauto.enums.ApplicationStatus;
import com.jobauto.enums.JobPortal;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "job_applications")
public class JobApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_listing_id", nullable = false, unique = true)
    private JobListing jobListing;

    @Column(name = "dedup_signature", nullable = false, unique = true, length = 255)
    private String dedupSignature;

    @Column(name = "company_name", nullable = false, length = 200)
    private String companyName;

    @Column(name = "job_title", nullable = false, length = 250)
    private String jobTitle;

    @Column(name = "job_location", nullable = false, length = 200)
    private String jobLocation;

    @Column(name = "job_url", nullable = false, length = 700)
    private String jobUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private JobPortal portal;

    @Column(name = "match_percentage", nullable = false)
    private double matchPercentage = 0.0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ApplicationStatus status = ApplicationStatus.PENDING;

    @Column(name = "approved_by_user", nullable = false)
    private boolean approvedByUser = false;

    @Column(name = "approved_at")
    private Instant approvedAt;

    @Column(name = "portal_confirmed", nullable = false)
    private boolean portalConfirmed = false;

    @Column(name = "portal_confirmation_text", columnDefinition = "TEXT")
    private String portalConfirmationText;

    @Column(name = "prepared_payload_json", columnDefinition = "LONGTEXT")
    private String preparedPayloadJson;

    @Column(name = "pre_submit_screenshot_path", length = 500)
    private String preSubmitScreenshotPath;

    @Column(name = "step_logs_json", columnDefinition = "LONGTEXT")
    private String stepLogsJson;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "application_date")
    private LocalDate applicationDate;

    @Column(name = "submitted_at")
    private Instant submittedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
        if (applicationDate == null) {
            applicationDate = LocalDate.now();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public JobListing getJobListing() { return jobListing; }
    public void setJobListing(JobListing jobListing) { this.jobListing = jobListing; }
    public String getDedupSignature() { return dedupSignature; }
    public void setDedupSignature(String dedupSignature) { this.dedupSignature = dedupSignature; }
    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }
    public String getJobTitle() { return jobTitle; }
    public void setJobTitle(String jobTitle) { this.jobTitle = jobTitle; }
    public String getJobLocation() { return jobLocation; }
    public void setJobLocation(String jobLocation) { this.jobLocation = jobLocation; }
    public String getJobUrl() { return jobUrl; }
    public void setJobUrl(String jobUrl) { this.jobUrl = jobUrl; }
    public JobPortal getPortal() { return portal; }
    public void setPortal(JobPortal portal) { this.portal = portal; }
    public double getMatchPercentage() { return matchPercentage; }
    public void setMatchPercentage(double matchPercentage) { this.matchPercentage = matchPercentage; }
    public ApplicationStatus getStatus() { return status; }
    public void setStatus(ApplicationStatus status) { this.status = status; }
    public boolean isApprovedByUser() { return approvedByUser; }
    public void setApprovedByUser(boolean approvedByUser) { this.approvedByUser = approvedByUser; }
    public Instant getApprovedAt() { return approvedAt; }
    public void setApprovedAt(Instant approvedAt) { this.approvedAt = approvedAt; }
    public boolean isPortalConfirmed() { return portalConfirmed; }
    public void setPortalConfirmed(boolean portalConfirmed) { this.portalConfirmed = portalConfirmed; }
    public String getPortalConfirmationText() { return portalConfirmationText; }
    public void setPortalConfirmationText(String portalConfirmationText) { this.portalConfirmationText = portalConfirmationText; }
    public String getPreparedPayloadJson() { return preparedPayloadJson; }
    public void setPreparedPayloadJson(String preparedPayloadJson) { this.preparedPayloadJson = preparedPayloadJson; }
    public String getPreSubmitScreenshotPath() { return preSubmitScreenshotPath; }
    public void setPreSubmitScreenshotPath(String preSubmitScreenshotPath) { this.preSubmitScreenshotPath = preSubmitScreenshotPath; }
    public String getStepLogsJson() { return stepLogsJson; }
    public void setStepLogsJson(String stepLogsJson) { this.stepLogsJson = stepLogsJson; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
    public LocalDate getApplicationDate() { return applicationDate; }
    public void setApplicationDate(LocalDate applicationDate) { this.applicationDate = applicationDate; }
    public Instant getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
