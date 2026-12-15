package com.jobauto.automation;

import com.jobauto.entity.PortalSessionConfig;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;

/**
 * Creates Selenium WebDriver instances configured with the user's own authenticated
 * Chrome profile when provided, without ever bypassing security controls.
 */
@Component
public class SeleniumDriverFactory {

    private final boolean defaultHeadless;
    private final String defaultChromeBinary;
    private final String defaultUserDataDir;
    private final String defaultProfileDir;
    private final int pageLoadTimeoutSeconds;
    private final int implicitWaitSeconds;

    public SeleniumDriverFactory(
            @Value("${app.selenium.headless:false}") boolean defaultHeadless,
            @Value("${app.selenium.chrome-binary:}") String defaultChromeBinary,
            @Value("${app.selenium.chrome-user-data-dir:}") String defaultUserDataDir,
            @Value("${app.selenium.chrome-profile-dir:Default}") String defaultProfileDir,
            @Value("${app.selenium.page-load-timeout-seconds:30}") int pageLoadTimeoutSeconds,
            @Value("${app.selenium.implicit-wait-seconds:5}") int implicitWaitSeconds) {
        this.defaultHeadless = defaultHeadless;
        this.defaultChromeBinary = defaultChromeBinary;
        this.defaultUserDataDir = defaultUserDataDir;
        this.defaultProfileDir = defaultProfileDir;
        this.pageLoadTimeoutSeconds = pageLoadTimeoutSeconds;
        this.implicitWaitSeconds = implicitWaitSeconds;
    }

    public WebDriver createChromeDriver(PortalSessionConfig sessionConfig, boolean forceHeadless) {
        ChromeOptions options = new ChromeOptions();

        boolean useHeadless = forceHeadless || defaultHeadless;
        if (useHeadless) {
            options.addArguments("--headless=new");
        }

        options.addArguments(
                "--no-sandbox",
                "--disable-dev-shm-usage",
                "--window-size=1366,900",
                "--remote-allow-origins=*"
        );

        String resolvedBinary = resolveChromeBinary();
        if (resolvedBinary != null) {
            options.setBinary(resolvedBinary);
        }

        String userDataDir = (sessionConfig != null && sessionConfig.isUseAuthenticatedBrowserSession()
                && sessionConfig.getChromeUserDataDir() != null && !sessionConfig.getChromeUserDataDir().isBlank())
                ? sessionConfig.getChromeUserDataDir().trim()
                : defaultUserDataDir;

        String profileDir = (sessionConfig != null && sessionConfig.getChromeProfileName() != null
                && !sessionConfig.getChromeProfileName().isBlank())
                ? sessionConfig.getChromeProfileName().trim()
                : defaultProfileDir;

        if (!useHeadless && userDataDir != null && !userDataDir.isBlank()) {
            Path dirPath = Paths.get(userDataDir);
            if (Files.exists(dirPath)) {
                options.addArguments("--user-data-dir=" + dirPath.toAbsolutePath());
                if (profileDir != null && !profileDir.isBlank()) {
                    options.addArguments("--profile-directory=" + profileDir);
                }
            }
        }

        ChromeDriver driver = new ChromeDriver(options);
        driver.manage().timeouts().pageLoadTimeout(Duration.ofSeconds(pageLoadTimeoutSeconds));
        driver.manage().timeouts().implicitlyWait(Duration.ofSeconds(implicitWaitSeconds));
        return driver;
    }

    private String resolveChromeBinary() {
        if (defaultChromeBinary != null && !defaultChromeBinary.isBlank() && Files.exists(Paths.get(defaultChromeBinary))) {
            return defaultChromeBinary;
        }
        String[] candidates = {
                "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
                "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
                "/usr/bin/google-chrome",
                "/usr/bin/chromium"
        };
        for (String c : candidates) {
            if (Files.exists(Paths.get(c))) {
                return c;
            }
        }
        return null;
    }
}
