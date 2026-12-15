package com.jobauto.entity;

import com.jobauto.enums.JobFilterStatus;
import com.jobauto.enums.JobPortal;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "job_listings")
public class JobListing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private JobPortal portal;

    @Column(name = "external_job_id", length = 180)
    private String externalJobId;

    @Column(name = "dedup_key", nullable = false, unique = true, length = 255)
    private String dedupKey;

    @Column(name = "company_name", nullable = false, length = 200)
    private String companyName;

    @Column(name = "job_title", nullable = false, length = 250)
    private String jobTitle;

    @Column(name = "job_location", nullable = false, length = 200)
    private String jobLocation;

    @Column(name = "job_url", nullable = false, length = 700)
    private String jobUrl;

    @Column(columnDefinition = "LONGTEXT")
    private String description;

    @Column(name = "required_skills", columnDefinition = "TEXT")
    private String requiredSkills;

    @Column(name = "min_experience_years")
    private Double minExperienceYears;

    @Column(name = "max_experience_years")
    private Double maxExperienceYears;

    @Column(name = "education_requirement", length = 255)
    private String educationRequirement;

    @Column(name = "graduation_year_requirement", length = 100)
    private String graduationYearRequirement;

    @Column(name = "requires_payment", nullable = false)
    private boolean requiresPayment = false;

    @Column(nullable = false)
    private boolean suspicious = false;

    @Column(nullable = false)
    private boolean eligible = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "filter_status", nullable = false, length = 40)
    private JobFilterStatus filterStatus = JobFilterStatus.ELIGIBLE;

    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    @Column(name = "match_percentage", nullable = false)
    private double matchPercentage = 0.0;

    @Column(name = "matched_skills", columnDefinition = "TEXT")
    private String matchedSkills;

    @Column(name = "missing_skills", columnDefinition = "TEXT")
    private String missingSkills;

    @Column(name = "match_breakdown_json", columnDefinition = "TEXT")
    private String matchBreakdownJson;

    @Column(name = "discovered_at", nullable = false, updatable = false)
    private Instant discoveredAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        discoveredAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public JobPortal getPortal() { return portal; }
    public void setPortal(JobPortal portal) { this.portal = portal; }
    public String getExternalJobId() { return externalJobId; }
    public void setExternalJobId(String externalJobId) { this.externalJobId = externalJobId; }
    public String getDedupKey() { return dedupKey; }
    public void setDedupKey(String dedupKey) { this.dedupKey = dedupKey; }
    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }
    public String getJobTitle() { return jobTitle; }
    public void setJobTitle(String jobTitle) { this.jobTitle = jobTitle; }
    public String getJobLocation() { return jobLocation; }
    public void setJobLocation(String jobLocation) { this.jobLocation = jobLocation; }
    public String getJobUrl() { return jobUrl; }
    public void setJobUrl(String jobUrl) { this.jobUrl = jobUrl; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getRequiredSkills() { return requiredSkills; }
    public void setRequiredSkills(String requiredSkills) { this.requiredSkills = requiredSkills; }
    public Double getMinExperienceYears() { return minExperienceYears; }
    public void setMinExperienceYears(Double minExperienceYears) { this.minExperienceYears = minExperienceYears; }
    public Double getMaxExperienceYears() { return maxExperienceYears; }
    public void setMaxExperienceYears(Double maxExperienceYears) { this.maxExperienceYears = maxExperienceYears; }
    public String getEducationRequirement() { return educationRequirement; }
    public void setEducationRequirement(String educationRequirement) { this.educationRequirement = educationRequirement; }
    public String getGraduationYearRequirement() { return graduationYearRequirement; }
    public void setGraduationYearRequirement(String graduationYearRequirement) { this.graduationYearRequirement = graduationYearRequirement; }
    public boolean isRequiresPayment() { return requiresPayment; }
    public void setRequiresPayment(boolean requiresPayment) { this.requiresPayment = requiresPayment; }
    public boolean isSuspicious() { return suspicious; }
    public void setSuspicious(boolean suspicious) { this.suspicious = suspicious; }
    public boolean isEligible() { return eligible; }
    public void setEligible(boolean eligible) { this.eligible = eligible; }
    public JobFilterStatus getFilterStatus() { return filterStatus; }
    public void setFilterStatus(JobFilterStatus filterStatus) { this.filterStatus = filterStatus; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    public double getMatchPercentage() { return matchPercentage; }
    public void setMatchPercentage(double matchPercentage) { this.matchPercentage = matchPercentage; }
    public String getMatchedSkills() { return matchedSkills; }
    public void setMatchedSkills(String matchedSkills) { this.matchedSkills = matchedSkills; }
    public String getMissingSkills() { return missingSkills; }
    public void setMissingSkills(String missingSkills) { this.missingSkills = missingSkills; }
    public String getMatchBreakdownJson() { return matchBreakdownJson; }
    public void setMatchBreakdownJson(String matchBreakdownJson) { this.matchBreakdownJson = matchBreakdownJson; }
    public Instant getDiscoveredAt() { return discoveredAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
