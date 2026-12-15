package com.jobauto.automation;

import com.jobauto.entity.JobListing;
import com.jobauto.entity.ResumeProfile;
import com.jobauto.enums.JobPortal;
import org.openqa.selenium.WebDriver;

import java.nio.file.Path;
import java.util.List;
import java.util.Map;

public interface PortalApplicationHandler {

    record PreparationResult(
            boolean readyForApproval,
            Map<String, Object> filledFields,
            List<String> stepLogs,
            Path screenshotPath,
            String reviewNotes
    ) {}

    record SubmissionResult(
            boolean confirmed,
            String confirmationText,
            List<String> stepLogs
    ) {}

    boolean supports(JobListing job);

    default JobPortal portalType() {
        return JobPortal.OTHER;
    }

    PreparationResult prepareApplication(WebDriver driver, JobListing job, ResumeProfile profile, Path screenshotDir);

    SubmissionResult submitAfterApproval(WebDriver driver, JobListing job, ResumeProfile profile, Path screenshotDir);
}
