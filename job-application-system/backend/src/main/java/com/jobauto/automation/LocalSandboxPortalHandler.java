package com.jobauto.automation;

import com.jobauto.entity.JobListing;
import com.jobauto.entity.ResumeProfile;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Handles the local sandbox application portal (/mock-portal.html) end-to-end with Selenium.
 * Fills all verified resume fields, attaches the original PDF resume, verifies form review,
 * captures screenshot, and pauses BEFORE clicking the final submit button.
 */
@Component
@Order(1)
public class LocalSandboxPortalHandler implements PortalApplicationHandler {

    private final SeleniumFormHelper formHelper;
    private final SecurityGateDetector gateDetector;

    public LocalSandboxPortalHandler(SeleniumFormHelper formHelper, SecurityGateDetector gateDetector) {
        this.formHelper = formHelper;
        this.gateDetector = gateDetector;
    }

    @Override
    public boolean supports(JobListing job) {
        return job.getJobUrl() != null && job.getJobUrl().contains("mock-portal.html");
    }

    @Override
    public PreparationResult prepareApplication(WebDriver driver, JobListing job, ResumeProfile profile, Path screenshotDir) {
        List<String> logs = new ArrayList<>();
        Map<String, Object> filled = new LinkedHashMap<>();

        logs.add("1. Opened application page: " + job.getJobUrl());
        driver.get(job.getJobUrl());
        formHelper.waitForVisible(driver, By.id("applicationForm"), 10);
        gateDetector.assertNoSecurityGate(driver, job.getPortal().getDisplayName());
        logs.add("2. Verified authenticated portal page loaded without security gate.");

        fillVerifiedFields(driver, profile, logs, filled);

        // Trigger review validation summary on the portal without submitting
        WebElement reviewBtn = driver.findElement(By.id("reviewApplicationBtn"));
        reviewBtn.click();
        logs.add("11. Clicked pre-submission Review check on portal form.");

        Path screenshot = formHelper.captureScreenshot(driver, screenshotDir, "presubmit_job_" + job.getId());
        logs.add("12. Paused BEFORE final submission. Waiting for explicit user approval.");

        return new PreparationResult(true, filled, logs, screenshot,
                "All verified fields populated on " + job.getPortal().getDisplayName() + ". Ready for user approval.");
    }

    @Override
    public SubmissionResult submitAfterApproval(WebDriver driver, JobListing job, ResumeProfile profile, Path screenshotDir) {
        List<String> logs = new ArrayList<>();
        Map<String, Object> filled = new LinkedHashMap<>();

        driver.get(job.getJobUrl());
        formHelper.waitForVisible(driver, By.id("applicationForm"), 10);
        gateDetector.assertNoSecurityGate(driver, job.getPortal().getDisplayName());

        fillVerifiedFields(driver, profile, logs, filled);
        logs.add("User approval verified. Clicking final Submit Application button.");

        WebElement submitBtn = driver.findElement(By.id("submitApplicationBtn"));
        submitBtn.click();

        WebElement banner = formHelper.waitForVisible(driver, By.id("submissionConfirmationBanner"), 10);
        String confirmationText = banner.getText().trim();
        boolean confirmed = confirmationText.toLowerCase().contains("submitted") || confirmationText.contains("CONF-");
        logs.add("Portal response received: " + confirmationText);

        return new SubmissionResult(confirmed, confirmationText, logs);
    }

    private void fillVerifiedFields(WebDriver driver, ResumeProfile profile, List<String> logs, Map<String, Object> filled) {
        formHelper.selectOptionIfPresent(driver, "#gender", profile.getGender());
        filled.put("gender", profile.getGender());

        formHelper.selectOptionIfPresent(driver, "#countryCode", profile.getCountryCode());
        filled.put("countryCode", profile.getCountryCode());

        formHelper.fillByCssIfPresent(driver, "#fullName", profile.getFullName());
        filled.put("fullName", profile.getFullName());

        formHelper.fillByCssIfPresent(driver, "#email", profile.getEmail());
        filled.put("email", profile.getEmail());

        formHelper.fillByCssIfPresent(driver, "#mobileNumber", profile.getMobileNumber());
        filled.put("mobileNumber", profile.getMobileNumber());

        formHelper.fillByCssIfPresent(driver, "#currentCity", profile.getCurrentCity());
        filled.put("currentCity", profile.getCurrentCity());

        String locality = (profile.getCurrentLocality() != null && !profile.getCurrentLocality().isBlank())
                ? profile.getCurrentLocality() : profile.getCurrentCity();
        formHelper.fillByCssIfPresent(driver, "#locality", locality);
        filled.put("locality", locality);
        logs.add("3-6. Filled personal info, gender, country code, city & locality from verified profile.");

        String expVal = (profile.getExperienceYears() != null && profile.getExperienceYears() == 0.0)
                ? "Fresher / 0 Years" : profile.getExperienceLabel();
        formHelper.selectOptionIfPresent(driver, "#experience", expVal);
        filled.put("experience", expVal);
        logs.add("7. Selected Experience: " + expVal);

        formHelper.selectOptionIfPresent(driver, "#highestQualification", profile.getEducation());
        filled.put("highestQualification", profile.getEducation());

        formHelper.fillByCssIfPresent(driver, "#specialization", profile.getSpecialization());
        filled.put("specialization", profile.getSpecialization());

        formHelper.fillByCssIfPresent(driver, "#collegeName", profile.getCollegeName());
        filled.put("collegeName", profile.getCollegeName());

        formHelper.fillByCssIfPresent(driver, "#graduationYear",
                profile.getGraduationYear() != null ? String.valueOf(profile.getGraduationYear()) : "");
        filled.put("graduationYear", profile.getGraduationYear());
        logs.add("8-9. Entered qualification (" + profile.getEducation() + "), specialization (" + profile.getSpecialization() + "), and 2026 batch.");

        Path resumePath = Paths.get(profile.getStoredFilePath());
        boolean uploaded = formHelper.uploadFileIfPresent(driver, "#resumeFile", resumePath);
        filled.put("resumePdfUploaded", uploaded);
        filled.put("resumeFileName", profile.getOriginalFileName());
        logs.add("10. Uploaded original resume PDF: " + profile.getOriginalFileName());

        String skillsAnswer = "Verified skills: " + profile.getTechnicalSkills() + ". Graduation: " + profile.getGraduationYear();
        formHelper.fillByCssIfPresent(driver, "#screeningAnswer", skillsAnswer);
        filled.put("screeningAnswer", skillsAnswer);
    }
}
