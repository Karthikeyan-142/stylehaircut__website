package com.jobauto.dto;

import com.jobauto.enums.JobPortal;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

import java.time.Instant;
import java.util.List;

public class AutomationDto {

    public static class DashboardSummaryResponse {
        private long totalJobsDiscovered;
        private long eligibleJobs;
        private long jobsMatched;
        private long applicationsPrepared;
        private long applicationsSubmitted;
        private long applicationsPending;
        private long rejectedApplications;
        private long filteredOutJobs;
        private long duplicateJobsPrevented;
        private long unreadNotifications;
        private boolean resumeUploaded;
        private boolean resumeVerified;
        private String resumeOwnerName;
        private String resumeFileName;
        private List<NotificationItem> notifications;
        private List<RunLogItem> recentRuns;

        public long getTotalJobsDiscovered() { return totalJobsDiscovered; }
        public void setTotalJobsDiscovered(long totalJobsDiscovered) { this.totalJobsDiscovered = totalJobsDiscovered; }
        public long getEligibleJobs() { return eligibleJobs; }
        public void setEligibleJobs(long eligibleJobs) { this.eligibleJobs = eligibleJobs; }
        public long getJobsMatched() { return jobsMatched; }
        public void setJobsMatched(long jobsMatched) { this.jobsMatched = jobsMatched; }
        public long getApplicationsPrepared() { return applicationsPrepared; }
        public void setApplicationsPrepared(long applicationsPrepared) { this.applicationsPrepared = applicationsPrepared; }
        public long getApplicationsSubmitted() { return applicationsSubmitted; }
        public void setApplicationsSubmitted(long applicationsSubmitted) { this.applicationsSubmitted = applicationsSubmitted; }
        public long getApplicationsPending() { return applicationsPending; }
        public void setApplicationsPending(long applicationsPending) { this.applicationsPending = applicationsPending; }
        public long getRejectedApplications() { return rejectedApplications; }
        public void setRejectedApplications(long rejectedApplications) { this.rejectedApplications = rejectedApplications; }
        public long getFilteredOutJobs() { return filteredOutJobs; }
        public void setFilteredOutJobs(long filteredOutJobs) { this.filteredOutJobs = filteredOutJobs; }
        public long getDuplicateJobsPrevented() { return duplicateJobsPrevented; }
        public void setDuplicateJobsPrevented(long duplicateJobsPrevented) { this.duplicateJobsPrevented = duplicateJobsPrevented; }
        public long getUnreadNotifications() { return unreadNotifications; }
        public void setUnreadNotifications(long unreadNotifications) { this.unreadNotifications = unreadNotifications; }
        public boolean isResumeUploaded() { return resumeUploaded; }
        public void setResumeUploaded(boolean resumeUploaded) { this.resumeUploaded = resumeUploaded; }
        public boolean isResumeVerified() { return resumeVerified; }
        public void setResumeVerified(boolean resumeVerified) { this.resumeVerified = resumeVerified; }
        public String getResumeOwnerName() { return resumeOwnerName; }
        public void setResumeOwnerName(String resumeOwnerName) { this.resumeOwnerName = resumeOwnerName; }
        public String getResumeFileName() { return resumeFileName; }
        public void setResumeFileName(String resumeFileName) { this.resumeFileName = resumeFileName; }
        public List<NotificationItem> getNotifications() { return notifications; }
        public void setNotifications(List<NotificationItem> notifications) { this.notifications = notifications; }
        public List<RunLogItem> getRecentRuns() { return recentRuns; }
        public void setRecentRuns(List<RunLogItem> recentRuns) { this.recentRuns = recentRuns; }
    }

    public static class NotificationItem {
        private Long id;
        private String type;
        private String title;
        private String message;
        private Long applicationId;
        private boolean read;
        private Instant createdAt;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
        public Long getApplicationId() { return applicationId; }
        public void setApplicationId(Long applicationId) { this.applicationId = applicationId; }
        public boolean isRead() { return read; }
        public void setRead(boolean read) { this.read = read; }
        public Instant getCreatedAt() { return createdAt; }
        public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    }

    public static class RunLogItem {
        private Long id;
        private String triggerType;
        private String status;
        private int jobsDiscovered;
        private int eligibleJobs;
        private int duplicatesPrevented;
        private int jobsMatched;
        private int applicationsPrepared;
        private int notificationsCreated;
        private String summaryMessage;
        private Instant startedAt;
        private Instant finishedAt;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getTriggerType() { return triggerType; }
        public void setTriggerType(String triggerType) { this.triggerType = triggerType; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public int getJobsDiscovered() { return jobsDiscovered; }
        public void setJobsDiscovered(int jobsDiscovered) { this.jobsDiscovered = jobsDiscovered; }
        public int getEligibleJobs() { return eligibleJobs; }
        public void setEligibleJobs(int eligibleJobs) { this.eligibleJobs = eligibleJobs; }
        public int getDuplicatesPrevented() { return duplicatesPrevented; }
        public void setDuplicatesPrevented(int duplicatesPrevented) { this.duplicatesPrevented = duplicatesPrevented; }
        public int getJobsMatched() { return jobsMatched; }
        public void setJobsMatched(int jobsMatched) { this.jobsMatched = jobsMatched; }
        public int getApplicationsPrepared() { return applicationsPrepared; }
        public void setApplicationsPrepared(int applicationsPrepared) { this.applicationsPrepared = applicationsPrepared; }
        public int getNotificationsCreated() { return notificationsCreated; }
        public void setNotificationsCreated(int notificationsCreated) { this.notificationsCreated = notificationsCreated; }
        public String getSummaryMessage() { return summaryMessage; }
        public void setSummaryMessage(String summaryMessage) { this.summaryMessage = summaryMessage; }
        public Instant getStartedAt() { return startedAt; }
        public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
        public Instant getFinishedAt() { return finishedAt; }
        public void setFinishedAt(Instant finishedAt) { this.finishedAt = finishedAt; }
    }

    public static class ScheduleConfigDto {
        private boolean enabled;

        @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Daily run time must be HH:mm (24-hour)")
        private String dailyRunTime = "09:00";

        private String cronExpression;
        private boolean autoJobDiscovery = true;
        private boolean autoResumeMatching = true;
        private boolean autoFormPreparation = true;
        private boolean approvalNotificationsEnabled = true;

        @Min(1) @Max(50)
        private int maxApplicationsPerRun = 10;

        @Min(0) @Max(100)
        private double minMatchThreshold = 55.0;

        private Instant lastRunAt;

        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public String getDailyRunTime() { return dailyRunTime; }
        public void setDailyRunTime(String dailyRunTime) { this.dailyRunTime = dailyRunTime; }
        public String getCronExpression() { return cronExpression; }
        public void setCronExpression(String cronExpression) { this.cronExpression = cronExpression; }
        public boolean isAutoJobDiscovery() { return autoJobDiscovery; }
        public void setAutoJobDiscovery(boolean autoJobDiscovery) { this.autoJobDiscovery = autoJobDiscovery; }
        public boolean isAutoResumeMatching() { return autoResumeMatching; }
        public void setAutoResumeMatching(boolean autoResumeMatching) { this.autoResumeMatching = autoResumeMatching; }
        public boolean isAutoFormPreparation() { return autoFormPreparation; }
        public void setAutoFormPreparation(boolean autoFormPreparation) { this.autoFormPreparation = autoFormPreparation; }
        public boolean isApprovalNotificationsEnabled() { return approvalNotificationsEnabled; }
        public void setApprovalNotificationsEnabled(boolean approvalNotificationsEnabled) { this.approvalNotificationsEnabled = approvalNotificationsEnabled; }
        public int getMaxApplicationsPerRun() { return maxApplicationsPerRun; }
        public void setMaxApplicationsPerRun(int maxApplicationsPerRun) { this.maxApplicationsPerRun = maxApplicationsPerRun; }
        public double getMinMatchThreshold() { return minMatchThreshold; }
        public void setMinMatchThreshold(double minMatchThreshold) { this.minMatchThreshold = minMatchThreshold; }
        public Instant getLastRunAt() { return lastRunAt; }
        public void setLastRunAt(Instant lastRunAt) { this.lastRunAt = lastRunAt; }
    }

    public static class PortalConfigDto {
        private JobPortal portal;
        private String displayName;
        private boolean enabled;
        private boolean useAuthenticatedBrowserSession;
        private String chromeUserDataDir;
        private String chromeProfileName;
        private String maskedUsername;
        private String usernameInput;
        private String notesInput;
        private Instant updatedAt;

        public JobPortal getPortal() { return portal; }
        public void setPortal(JobPortal portal) { this.portal = portal; }
        public String getDisplayName() { return displayName; }
        public void setDisplayName(String displayName) { this.displayName = displayName; }
        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public boolean isUseAuthenticatedBrowserSession() { return useAuthenticatedBrowserSession; }
        public void setUseAuthenticatedBrowserSession(boolean useAuthenticatedBrowserSession) { this.useAuthenticatedBrowserSession = useAuthenticatedBrowserSession; }
        public String getChromeUserDataDir() { return chromeUserDataDir; }
        public void setChromeUserDataDir(String chromeUserDataDir) { this.chromeUserDataDir = chromeUserDataDir; }
        public String getChromeProfileName() { return chromeProfileName; }
        public void setChromeProfileName(String chromeProfileName) { this.chromeProfileName = chromeProfileName; }
        public String getMaskedUsername() { return maskedUsername; }
        public void setMaskedUsername(String maskedUsername) { this.maskedUsername = maskedUsername; }
        public String getUsernameInput() { return usernameInput; }
        public void setUsernameInput(String usernameInput) { this.usernameInput = usernameInput; }
        public String getNotesInput() { return notesInput; }
        public void setNotesInput(String notesInput) { this.notesInput = notesInput; }
        public Instant getUpdatedAt() { return updatedAt; }
        public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    }
}
