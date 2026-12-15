package com.jobauto.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "automation_schedule_configs")
public class AutomationScheduleConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private boolean enabled = false;

    @Column(name = "daily_run_time", nullable = false, length = 10)
    private String dailyRunTime = "09:00";

    @Column(name = "cron_expression", nullable = false, length = 60)
    private String cronExpression = "0 0 9 * * *";

    @Column(name = "auto_job_discovery", nullable = false)
    private boolean autoJobDiscovery = true;

    @Column(name = "auto_resume_matching", nullable = false)
    private boolean autoResumeMatching = true;

    @Column(name = "auto_form_preparation", nullable = false)
    private boolean autoFormPreparation = true;

    @Column(name = "approval_notifications_enabled", nullable = false)
    private boolean approvalNotificationsEnabled = true;

    @Column(name = "max_applications_per_run", nullable = false)
    private int maxApplicationsPerRun = 10;

    @Column(name = "min_match_threshold", nullable = false)
    private double minMatchThreshold = 55.0;

    @Column(name = "last_run_at")
    private Instant lastRunAt;

    @Column(name = "next_run_at")
    private Instant nextRunAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    protected void onSave() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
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
    public Instant getNextRunAt() { return nextRunAt; }
    public void setNextRunAt(Instant nextRunAt) { this.nextRunAt = nextRunAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
