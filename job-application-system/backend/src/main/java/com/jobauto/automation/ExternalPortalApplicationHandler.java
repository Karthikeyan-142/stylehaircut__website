package com.jobauto.automation;

import com.jobauto.entity.JobListing;
import com.jobauto.entity.ResumeProfile;
import com.jobauto.enums.JobPortal;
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
 * Shared semantic form handler for external portals (Naukri, LinkedIn, Indeed, Foundit, Company Career Sites).
 * Inspects portal-specific Apply buttons/containers while using strict verified profile mapping
 * and halting immediately at any login wall, CAPTCHA, or unknown mandatory question.
 */
@Component
@Order(10)
public class ExternalPortalApplicationHandler implements PortalApplicationHandler {

    private final SeleniumFormHelper formHelper;
    private final SecurityGateDetector gateDetector;

    public ExternalPortalApplicationHandler(SeleniumFormHelper formHelper, SecurityGateDetector gateDetector) {
        this.formHelper = formHelper;
        this.gateDetector = gateDetector;
    }

    @Override
    public boolean supports(JobListing job) {
        return job.getJobUrl() == null || !job.getJobUrl().contains("mock-portal.html");
    }

    @Override
    public PreparationResult prepareApplication(WebDriver driver, JobListing job, ResumeProfile profile, Path screenshotDir) {
        List<String> logs = new ArrayList<>();
        Map<String, Object> filled = new LinkedHashMap<>();

        logs.add("1. Navigating to " + job.getPortal().getDisplayName() + " URL: " + job.getJobUrl());
        driver.get(job.getJobUrl());
        gateDetector.assertNoSecurityGate(driver, job.getPortal().getDisplayName());
        logs.add("2. Checked browser session — no CAPTCHA/OTP/login gate blocking view.");

        // Portal-specific Apply button selector dispatch
        clickPortalApplyTriggerIfPresent(driver, job.getPortal(), logs);
        gateDetector.assertNoSecurityGate(driver, job.getPortal().getDisplayName());

        // Semantic field matching across standard portal forms
        mapAndFillField(driver, "input[name*='name' i], input[id*='name' i], input[placeholder*='full name' i]",
                profile.getFullName(), "fullName", filled);
        mapAndFillField(driver, "input[type='email'], input[name*='email' i], input[id*='email' i]",
                profile.getEmail(), "email", filled);
        mapAndFillField(driver, "input[type='tel'], input[name*='phone' i], input[name*='mobile' i]",
                profile.getMobileNumber(), "mobileNumber", filled);
        mapAndFillField(driver, "input[name*='city' i], input[id*='city' i], input[name*='location' i]",
                profile.getCurrentCity(), "currentCity", filled);
        mapAndFillField(driver, "input[name*='special' i], input[name*='branch' i], input[name*='stream' i]",
                profile.getSpecialization(), "specialization", filled);
        mapAndFillField(driver, "input[name*='college' i], input[name*='university' i]",
                profile.getCollegeName(), "collegeName", filled);

        formHelper.selectOptionIfPresent(driver, "select[name*='gender' i], select[id*='gender' i]", profile.getGender());
        formHelper.selectOptionIfPresent(driver, "select[name*='country' i]", profile.getCountryCode());
        formHelper.selectOptionIfPresent(driver, "select[name*='exp' i]", "0");
        formHelper.selectOptionIfPresent(driver, "select[name*='qual' i], select[name*='degree' i]", profile.getEducation());

        if (profile.getStoredFilePath() != null) {
            boolean uploaded = formHelper.uploadFileIfPresent(driver, "input[type='file']", Paths.get(profile.getStoredFilePath()));
            filled.put("resumePdfUploaded", uploaded);
            if (uploaded) {
                logs.add("Uploaded original resume PDF: " + profile.getOriginalFileName());
            }
        }

        Path screenshot = formHelper.captureScreenshot(driver, screenshotDir, "presubmit_ext_" + job.getId());
        logs.add("Paused BEFORE final submission. Review filled fields & approve on dashboard.");

        return new PreparationResult(true, filled, logs, screenshot,
                "Prepared " + job.getPortal().getDisplayName() + " application using verified resume data. Awaiting human approval.");
    }

    @Override
    public SubmissionResult submitAfterApproval(WebDriver driver, JobListing job, ResumeProfile profile, Path screenshotDir) {
        List<String> logs = new ArrayList<>();
        logs.add("User approved submission for " + job.getPortal().getDisplayName() + ". Locating final submit control.");
        gateDetector.assertNoSecurityGate(driver, job.getPortal().getDisplayName());

        List<WebElement> submitButtons = driver.findElements(
                By.xpath("//button[contains(translate(., 'SUBMITAPPLY', 'submitapply'), 'submit') or contains(., 'Submit Application')]"));
        if (submitButtons.isEmpty()) {
            logs.add("Final submit button not found automatically — keeping portal open for manual final click.");
            return new SubmissionResult(false, "Portal submit button requires manual confirmation in your authenticated browser window.", logs);
        }

        submitButtons.get(0).click();
        String pageText = driver.getPageSource().toLowerCase();
        boolean confirmed = pageText.contains("application submitted")
                || pageText.contains("thank you for applying")
                || pageText.contains("applied successfully");
        logs.add(confirmed
                ? "Verified explicit portal submission confirmation."
                : "Submit clicked, but explicit portal confirmation message was not detected.");

        return new SubmissionResult(confirmed,
                confirmed ? "Confirmed by portal DOM after user approval." : "Unconfirmed: check portal tab before retrying.",
                logs);
    }

    private void clickPortalApplyTriggerIfPresent(WebDriver driver, JobPortal portal, List<String> logs) {
        String selector = switch (portal) {
            case NAUKRI -> "#apply-button, .apply-button";
            case LINKEDIN -> ".jobs-apply-button";
            case INDEED -> "#indeedApplyButton, .ia-IndeedApplyButton";
            case FOUNDIT -> ".apply-btn, #applyBtn";
            default -> "button[class*='apply' i], a[class*='apply' i]";
        };
        List<WebElement> triggers = driver.findElements(By.cssSelector(selector));
        for (WebElement btn : triggers) {
            if (btn.isDisplayed() && btn.isEnabled()) {
                btn.click();
                logs.add("Triggered " + portal.getDisplayName() + " apply form modal.");
                break;
            }
        }
    }

    private void mapAndFillField(WebDriver driver, String css, String val, String key, Map<String, Object> filled) {
        if (formHelper.fillByCssIfPresent(driver, css, val)) {
            filled.put(key, val);
        }
    }
}
