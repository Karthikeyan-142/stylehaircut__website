package com.jobauto.automation;

import org.openqa.selenium.*;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.Select;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.Locale;

/**
 * Shared Selenium WebDriver form-filling, file-upload, and screenshot helper.
 */
@Component
public class SeleniumFormHelper {

    public boolean fillByCssIfPresent(WebDriver driver, String cssSelector, String value) {
        if (value == null || value.isBlank()) {
            return false;
        }
        List<WebElement> elements = driver.findElements(By.cssSelector(cssSelector));
        for (WebElement el : elements) {
            if (el.isDisplayed() && el.isEnabled()) {
                el.clear();
                el.sendKeys(value);
                return true;
            }
        }
        return false;
    }

    public boolean selectOptionIfPresent(WebDriver driver, String cssSelector, String targetValue) {
        if (targetValue == null || targetValue.isBlank()) {
            return false;
        }
        List<WebElement> elements = driver.findElements(By.cssSelector(cssSelector));
        for (WebElement el : elements) {
            if (el.isDisplayed() && el.isEnabled()) {
                Select select = new Select(el);
                String normTarget = targetValue.trim().toLowerCase(Locale.ROOT);
                for (WebElement option : select.getOptions()) {
                    String optText = option.getText().trim().toLowerCase(Locale.ROOT);
                    String optVal = String.valueOf(option.getAttribute("value")).trim().toLowerCase(Locale.ROOT);
                    if (optText.equals(normTarget) || optVal.equals(normTarget)
                            || optText.contains(normTarget) || normTarget.contains(optText)) {
                        select.selectByVisibleText(option.getText());
                        return true;
                    }
                }
            }
        }
        return false;
    }

    public boolean uploadFileIfPresent(WebDriver driver, String cssSelector, Path filePath) {
        if (filePath == null || !Files.exists(filePath)) {
            return false;
        }
        List<WebElement> elements = driver.findElements(By.cssSelector(cssSelector));
        for (WebElement el : elements) {
            try {
                el.sendKeys(filePath.toAbsolutePath().toString());
                return true;
            } catch (Exception ignored) {}
        }
        return false;
    }

    public WebElement waitForVisible(WebDriver driver, By locator, int timeoutSeconds) {
        WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(timeoutSeconds));
        return wait.until(ExpectedConditions.visibilityOfElementLocated(locator));
    }

    public Path captureScreenshot(WebDriver driver, Path screenshotDir, String filenamePrefix) {
        try {
            Files.createDirectories(screenshotDir);
            byte[] png = ((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES);
            Path out = screenshotDir.resolve(filenamePrefix + "_" + System.currentTimeMillis() + ".png");
            Files.write(out, png);
            return out;
        } catch (IOException | WebDriverException e) {
            return null;
        }
    }
}
