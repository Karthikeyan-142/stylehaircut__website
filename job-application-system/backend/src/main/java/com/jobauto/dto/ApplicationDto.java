package com.jobauto.dto;

import com.jobauto.enums.ApplicationStatus;
import com.jobauto.enums.JobPortal;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class ApplicationDto {

    public static class PrepareApplicationRequest {
        private Long jobListingId;
        private Boolean headless;

        public Long getJobListingId() { return jobListingId; }
        public void setJobListingId(Long jobListingId) { this.jobListingId = jobListingId; }
        public Boolean getHeadless() { return headless; }
        public void setHeadless(Boolean headless) { this.headless = headless; }
    }

    public static class ApproveSubmissionRequest {
        private Boolean headless;
        private String reviewerNote;

        public Boolean getHeadless() { return headless; }
        public void setHeadless(Boolean headless) { this.headless = headless; }
        public String getReviewerNote() { return reviewerNote; }
        public void setReviewerNote(String reviewerNote) { this.reviewerNote = reviewerNote; }
    }

    public static class RejectApplicationRequest {
        private String reason;

        public String getReason() { return reason; }
        public void setReason(String reason) { this.reason = reason; }
    }

    public static class JobApplicationResponse {
        private Long id;
        private Long jobListingId;
        private String companyName;
        private String jobTitle;
        private String jobLocation;
        private String jobUrl;
        private JobPortal portal;
        private String portalDisplayName;
        private double matchPercentage;
        private ApplicationStatus status;
        private boolean approvedByUser;
        private Instant approvedAt;
        private boolean portalConfirmed;
        private String portalConfirmationText;
        private Map<String, Object> preparedPayload;
        private String preSubmitScreenshotUrl;
        private List<String> stepLogs;
        private String errorMessage;
        private LocalDate applicationDate;
        private Instant submittedAt;
        private Instant updatedAt;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public Long getJobListingId() { return jobListingId; }
        public void setJobListingId(Long jobListingId) { this.jobListingId = jobListingId; }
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
        public String getPortalDisplayName() { return portalDisplayName; }
        public void setPortalDisplayName(String portalDisplayName) { this.portalDisplayName = portalDisplayName; }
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
        public Map<String, Object> getPreparedPayload() { return preparedPayload; }
        public void setPreparedPayload(Map<String, Object> preparedPayload) { this.preparedPayload = preparedPayload; }
        public String getPreSubmitScreenshotUrl() { return preSubmitScreenshotUrl; }
        public void setPreSubmitScreenshotUrl(String preSubmitScreenshotUrl) { this.preSubmitScreenshotUrl = preSubmitScreenshotUrl; }
        public List<String> getStepLogs() { return stepLogs; }
        public void setStepLogs(List<String> stepLogs) { this.stepLogs = stepLogs; }
        public String getErrorMessage() { return errorMessage; }
        public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
        public LocalDate getApplicationDate() { return applicationDate; }
        public void setApplicationDate(LocalDate applicationDate) { this.applicationDate = applicationDate; }
        public Instant getSubmittedAt() { return submittedAt; }
        public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
        public Instant getUpdatedAt() { return updatedAt; }
        public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    }
}
