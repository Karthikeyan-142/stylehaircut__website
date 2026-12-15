package com.jobauto.dto;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

public class ResumeDto {

    public static class ResumeVerificationRequest {
        @NotBlank(message = "Full name is required")
        private String fullName;

        @NotBlank(message = "Email address is required")
        @Email(message = "Please enter a valid email address")
        private String email;

        @NotBlank(message = "Mobile number is required")
        @Pattern(regexp = "^[0-9]{7,15}$", message = "Mobile number must contain 7 to 15 digits")
        private String mobileNumber;

        @NotBlank(message = "Country code is required")
        @Pattern(regexp = "^\\+[0-9]{1,4}$", message = "Country code must start with + (e.g. +91)")
        private String countryCode;

        @NotBlank(message = "Gender is required for portal forms")
        private String gender;

        @NotBlank(message = "Current city is required")
        private String currentCity;

        private String currentLocality;

        @NotBlank(message = "Education qualification is required")
        private String education;

        @NotBlank(message = "Specialization is required")
        private String specialization;

        @NotBlank(message = "College name is required")
        private String collegeName;

        @NotNull(message = "Graduation year is required")
        @Min(value = 2000, message = "Graduation year must be valid")
        @Max(value = 2035, message = "Graduation year must be valid")
        private Integer graduationYear;

        @NotBlank(message = "Experience level is required")
        private String experienceLabel;

        @NotNull(message = "Experience years is required")
        @DecimalMin(value = "0.0", message = "Experience years cannot be negative")
        @DecimalMax(value = "30.0", message = "Experience years must be realistic")
        private Double experienceYears;

        @NotBlank(message = "Technical skills cannot be empty")
        private String technicalSkills;

        private String certifications;
        private String projects;
        private String experienceDetails;
        private String preferredRoles;
        private String preferredLocations;

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getMobileNumber() { return mobileNumber; }
        public void setMobileNumber(String mobileNumber) { this.mobileNumber = mobileNumber; }
        public String getCountryCode() { return countryCode; }
        public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
        public String getGender() { return gender; }
        public void setGender(String gender) { this.gender = gender; }
        public String getCurrentCity() { return currentCity; }
        public void setCurrentCity(String currentCity) { this.currentCity = currentCity; }
        public String getCurrentLocality() { return currentLocality; }
        public void setCurrentLocality(String currentLocality) { this.currentLocality = currentLocality; }
        public String getEducation() { return education; }
        public void setEducation(String education) { this.education = education; }
        public String getSpecialization() { return specialization; }
        public void setSpecialization(String specialization) { this.specialization = specialization; }
        public String getCollegeName() { return collegeName; }
        public void setCollegeName(String collegeName) { this.collegeName = collegeName; }
        public Integer getGraduationYear() { return graduationYear; }
        public void setGraduationYear(Integer graduationYear) { this.graduationYear = graduationYear; }
        public String getExperienceLabel() { return experienceLabel; }
        public void setExperienceLabel(String experienceLabel) { this.experienceLabel = experienceLabel; }
        public Double getExperienceYears() { return experienceYears; }
        public void setExperienceYears(Double experienceYears) { this.experienceYears = experienceYears; }
        public String getTechnicalSkills() { return technicalSkills; }
        public void setTechnicalSkills(String technicalSkills) { this.technicalSkills = technicalSkills; }
        public String getCertifications() { return certifications; }
        public void setCertifications(String certifications) { this.certifications = certifications; }
        public String getProjects() { return projects; }
        public void setProjects(String projects) { this.projects = projects; }
        public String getExperienceDetails() { return experienceDetails; }
        public void setExperienceDetails(String experienceDetails) { this.experienceDetails = experienceDetails; }
        public String getPreferredRoles() { return preferredRoles; }
        public void setPreferredRoles(String preferredRoles) { this.preferredRoles = preferredRoles; }
        public String getPreferredLocations() { return preferredLocations; }
        public void setPreferredLocations(String preferredLocations) { this.preferredLocations = preferredLocations; }
    }

    public static class ResumeProfileResponse {
        private Long id;
        private String fullName;
        private String email;
        private String mobileNumber;
        private String countryCode;
        private String gender;
        private String currentCity;
        private String currentLocality;
        private String education;
        private String specialization;
        private String collegeName;
        private Integer graduationYear;
        private String experienceLabel;
        private Double experienceYears;
        private String technicalSkills;
        private List<String> skillList;
        private String certifications;
        private String projects;
        private String experienceDetails;
        private String preferredRoles;
        private String preferredLocations;
        private String originalFileName;
        private boolean hasResumePdf;
        private String rawExtractedText;
        private boolean verified;
        private Instant verifiedAt;
        private Instant updatedAt;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getMobileNumber() { return mobileNumber; }
        public void setMobileNumber(String mobileNumber) { this.mobileNumber = mobileNumber; }
        public String getCountryCode() { return countryCode; }
        public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
        public String getGender() { return gender; }
        public void setGender(String gender) { this.gender = gender; }
        public String getCurrentCity() { return currentCity; }
        public void setCurrentCity(String currentCity) { this.currentCity = currentCity; }
        public String getCurrentLocality() { return currentLocality; }
        public void setCurrentLocality(String currentLocality) { this.currentLocality = currentLocality; }
        public String getEducation() { return education; }
        public void setEducation(String education) { this.education = education; }
        public String getSpecialization() { return specialization; }
        public void setSpecialization(String specialization) { this.specialization = specialization; }
        public String getCollegeName() { return collegeName; }
        public void setCollegeName(String collegeName) { this.collegeName = collegeName; }
        public Integer getGraduationYear() { return graduationYear; }
        public void setGraduationYear(Integer graduationYear) { this.graduationYear = graduationYear; }
        public String getExperienceLabel() { return experienceLabel; }
        public void setExperienceLabel(String experienceLabel) { this.experienceLabel = experienceLabel; }
        public Double getExperienceYears() { return experienceYears; }
        public void setExperienceYears(Double experienceYears) { this.experienceYears = experienceYears; }
        public String getTechnicalSkills() { return technicalSkills; }
        public void setTechnicalSkills(String technicalSkills) { this.technicalSkills = technicalSkills; }
        public List<String> getSkillList() { return skillList; }
        public void setSkillList(List<String> skillList) { this.skillList = skillList; }
        public String getCertifications() { return certifications; }
        public void setCertifications(String certifications) { this.certifications = certifications; }
        public String getProjects() { return projects; }
        public void setProjects(String projects) { this.projects = projects; }
        public String getExperienceDetails() { return experienceDetails; }
        public void setExperienceDetails(String experienceDetails) { this.experienceDetails = experienceDetails; }
        public String getPreferredRoles() { return preferredRoles; }
        public void setPreferredRoles(String preferredRoles) { this.preferredRoles = preferredRoles; }
        public String getPreferredLocations() { return preferredLocations; }
        public void setPreferredLocations(String preferredLocations) { this.preferredLocations = preferredLocations; }
        public String getOriginalFileName() { return originalFileName; }
        public void setOriginalFileName(String originalFileName) { this.originalFileName = originalFileName; }
        public boolean isHasResumePdf() { return hasResumePdf; }
        public void setHasResumePdf(boolean hasResumePdf) { this.hasResumePdf = hasResumePdf; }
        public String getRawExtractedText() { return rawExtractedText; }
        public void setRawExtractedText(String rawExtractedText) { this.rawExtractedText = rawExtractedText; }
        public boolean isVerified() { return verified; }
        public void setVerified(boolean verified) { this.verified = verified; }
        public Instant getVerifiedAt() { return verifiedAt; }
        public void setVerifiedAt(Instant verifiedAt) { this.verifiedAt = verifiedAt; }
        public Instant getUpdatedAt() { return updatedAt; }
        public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    }
}
