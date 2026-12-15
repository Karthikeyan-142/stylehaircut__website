package com.jobauto.dto;

import com.jobauto.enums.JobFilterStatus;
import com.jobauto.enums.JobPortal;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public class JobDto {

    public static class JobDiscoveryRequest {
        private List<JobPortal> portals;
        private List<String> roles;
        private List<String> locations;

        public List<JobPortal> getPortals() { return portals; }
        public void setPortals(List<JobPortal> portals) { this.portals = portals; }
        public List<String> getRoles() { return roles; }
        public void setRoles(List<String> roles) { this.roles = roles; }
        public List<String> getLocations() { return locations; }
        public void setLocations(List<String> locations) { this.locations = locations; }
    }

    public static class ImportJobUrlRequest {
        @NotBlank(message = "Job URL is required")
        private String jobUrl;
        private JobPortal portal = JobPortal.COMPANY_CAREER;
        private String companyName;
        private String jobTitle;
        private String jobLocation;
        private String description;

        public String getJobUrl() { return jobUrl; }
        public void setJobUrl(String jobUrl) { this.jobUrl = jobUrl; }
        public JobPortal getPortal() { return portal; }
        public void setPortal(JobPortal portal) { this.portal = portal; }
        public String getCompanyName() { return companyName; }
        public void setCompanyName(String companyName) { this.companyName = companyName; }
        public String getJobTitle() { return jobTitle; }
        public void setJobTitle(String jobTitle) { this.jobTitle = jobTitle; }
        public String getJobLocation() { return jobLocation; }
        public void setJobLocation(String jobLocation) { this.jobLocation = jobLocation; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
    }

    public static class JobListingResponse {
        private Long id;
        private JobPortal portal;
        private String portalDisplayName;
        private String companyName;
        private String jobTitle;
        private String jobLocation;
        private String jobUrl;
        private String description;
        private String requiredSkills;
        private Double minExperienceYears;
        private Double maxExperienceYears;
        private String educationRequirement;
        private String graduationYearRequirement;
        private boolean requiresPayment;
        private boolean suspicious;
        private boolean eligible;
        private JobFilterStatus filterStatus;
        private String rejectionReason;
        private double matchPercentage;
        private List<String> matchedSkills;
        private List<String> missingSkills;
        private Map<String, Object> matchBreakdown;
        private boolean applicationExists;
        private Instant discoveredAt;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public JobPortal getPortal() { return portal; }
        public void setPortal(JobPortal portal) { this.portal = portal; }
        public String getPortalDisplayName() { return portalDisplayName; }
        public void setPortalDisplayName(String portalDisplayName) { this.portalDisplayName = portalDisplayName; }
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
        public List<String> getMatchedSkills() { return matchedSkills; }
        public void setMatchedSkills(List<String> matchedSkills) { this.matchedSkills = matchedSkills; }
        public List<String> getMissingSkills() { return missingSkills; }
        public void setMissingSkills(List<String> missingSkills) { this.missingSkills = missingSkills; }
        public Map<String, Object> getMatchBreakdown() { return matchBreakdown; }
        public void setMatchBreakdown(Map<String, Object> matchBreakdown) { this.matchBreakdown = matchBreakdown; }
        public boolean isApplicationExists() { return applicationExists; }
        public void setApplicationExists(boolean applicationExists) { this.applicationExists = applicationExists; }
        public Instant getDiscoveredAt() { return discoveredAt; }
        public void setDiscoveredAt(Instant discoveredAt) { this.discoveredAt = discoveredAt; }
    }

    public static class DiscoveryRunResponse {
        private int totalFetched;
        private int newlySaved;
        private int eligibleCount;
        private int rejectedCount;
        private int duplicatesPrevented;
        private List<String> warnings;

        public DiscoveryRunResponse(int totalFetched, int newlySaved, int eligibleCount, int rejectedCount, int duplicatesPrevented, List<String> warnings) {
            this.totalFetched = totalFetched;
            this.newlySaved = newlySaved;
            this.eligibleCount = eligibleCount;
            this.rejectedCount = rejectedCount;
            this.duplicatesPrevented = duplicatesPrevented;
            this.warnings = warnings;
        }

        public int getTotalFetched() { return totalFetched; }
        public int getNewlySaved() { return newlySaved; }
        public int getEligibleCount() { return eligibleCount; }
        public int getRejectedCount() { return rejectedCount; }
        public int getDuplicatesPrevented() { return duplicatesPrevented; }
        public List<String> getWarnings() { return warnings; }
    }
}
