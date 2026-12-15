package com.jobauto.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "automation_run_logs")
public class AutomationRunLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "trigger_type", nullable = false, length = 30)
    private String triggerType;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "jobs_discovered", nullable = false)
    private int jobsDiscovered;

    @Column(name = "eligible_jobs", nullable = false)
    private int eligibleJobs;

    @Column(name = "duplicates_prevented", nullable = false)
    private int duplicatesPrevented;

    @Column(name = "jobs_matched", nullable = false)
    private int jobsMatched;

    @Column(name = "applications_prepared", nullable = false)
    private int applicationsPrepared;

    @Column(name = "notifications_created", nullable = false)
    private int notificationsCreated;

    @Column(name = "summary_message", columnDefinition = "TEXT")
    private String summaryMessage;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "finished_at")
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
