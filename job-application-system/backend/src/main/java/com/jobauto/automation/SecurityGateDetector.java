package com.jobauto.automation;

import com.jobauto.exception.SecurityGateException;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;

/**
 * Inspects live browser DOM / URL for CAPTCHA, OTP, anti-bot challenges, or login walls.
 * Strictly halts automation whenever any security gate is present; never attempts to bypass.
 */
@Component
public class SecurityGateDetector {

    private static final List<String> CAPTCHA_KEYWORDS = List.of(
            "verify you are human",
            "i'm not a robot",
            "recaptcha",
            "hcaptcha",
            "cloudflare",
            "cf-turnstile",
            "security check",
            "unusual traffic",
            "enter otp",
            "one time password",
            "2-step verification",
            "two-factor authentication"
    );

    public void assertNoSecurityGate(WebDriver driver, String portalName) {
        String currentUrl = safeLower(driver.getCurrentUrl());
        String title = safeLower(driver.getTitle());
        String pageSource = "";
        try {
            pageSource = safeLower(driver.getPageSource());
        } catch (Exception ignored) {}

        for (String kw : CAPTCHA_KEYWORDS) {
            if (title.contains(kw) || pageSource.contains(kw)) {
                throw new SecurityGateException("CAPTCHA_OR_OTP",
                        "Paused on " + portalName + ": Detected '" + kw + "'. Please complete verification manually in the browser.");
            }
        }

        List<WebElement> captchaFrames = driver.findElements(
                By.cssSelector("iframe[src*='recaptcha'], iframe[src*='hcaptcha'], iframe[src*='turnstile'], .g-recaptcha, .h-captcha"));
        if (!captchaFrames.isEmpty()) {
            throw new SecurityGateException("CAPTCHA_WIDGET",
                    "Paused on " + portalName + ": CAPTCHA widget detected. Manual user resolution is required.");
        }

        if ((currentUrl.contains("/login") || currentUrl.contains("/signin") || currentUrl.contains("authwall"))
                && !currentUrl.contains("mock-portal")) {
            throw new SecurityGateException("LOGIN_REQUIRED",
                    "Paused on " + portalName + ": Portal requires your authenticated browser login session.");
        }
    }

    private String safeLower(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT);
    }
}
