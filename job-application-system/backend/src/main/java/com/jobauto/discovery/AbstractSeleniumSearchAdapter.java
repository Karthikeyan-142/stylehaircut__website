package com.jobauto.discovery;

import com.jobauto.automation.SecurityGateDetector;
import com.jobauto.automation.SeleniumDriverFactory;
import com.jobauto.entity.PortalSessionConfig;
import com.jobauto.exception.SecurityGateException;
import com.jobauto.repository.PortalSessionConfigRepository;
import org.openqa.selenium.WebDriver;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Shared base for authenticated browser-session portal discovery adapters.
 * Each concrete subclass supplies its own portal URL builder and DOM layout parser.
 */
public abstract class AbstractSeleniumSearchAdapter implements JobPortalAdapter {

    protected final Logger log = LoggerFactory.getLogger(getClass());

    private final SeleniumDriverFactory driverFactory;
    private final SecurityGateDetector gateDetector;
    private final PortalSessionConfigRepository portalSessionConfigRepository;
    private final boolean liveSearchEnabled;

    protected AbstractSeleniumSearchAdapter(
            SeleniumDriverFactory driverFactory,
            SecurityGateDetector gateDetector,
            PortalSessionConfigRepository portalSessionConfigRepository,
            @Value("${app.discovery.selenium-live-search-enabled:false}") boolean liveSearchEnabled) {
        this.driverFactory = driverFactory;
        this.gateDetector = gateDetector;
        this.portalSessionConfigRepository = portalSessionConfigRepository;
        this.liveSearchEnabled = liveSearchEnabled;
    }

    @Override
    public boolean isEnabled() {
        return liveSearchEnabled && portalSessionConfigRepository.findByPortal(getPortal())
                .map(PortalSessionConfig::isEnabled)
                .orElse(true);
    }

    @Override
    public List<DiscoveredJobCandidate> discoverJobs(List<String> roles, List<String> locations) {
        if (!isEnabled()) {
            return List.of();
        }
        PortalSessionConfig config = portalSessionConfigRepository.findByPortal(getPortal()).orElse(null);
        List<DiscoveredJobCandidate> collected = new ArrayList<>();
        WebDriver driver = null;
        try {
            driver = driverFactory.createChromeDriver(config, false);
            for (String role : roles.stream().limit(3).toList()) {
                for (String location : locations.stream().limit(2).toList()) {
                    String searchUrl = buildSearchUrl(role, location);
                    driver.get(searchUrl);
                    gateDetector.assertNoSecurityGate(driver, getPortal().getDisplayName());
                    collected.addAll(parseSearchResults(driver, location));
                }
            }
        } catch (SecurityGateException gateEx) {
            log.warn("Security gate paused discovery on {}: {}", getPortal(), gateEx.getMessage());
            throw gateEx;
        } catch (Exception ex) {
            log.warn("Discovery error on {}: {}", getPortal(), ex.getMessage());
        } finally {
            if (driver != null) {
                try {
                    driver.quit();
                } catch (Exception ignored) {}
            }
        }
        return collected;
    }

    protected String urlEncode(String value) {
        return URLEncoder.encode(value == null ? "" : value.trim(), StandardCharsets.UTF_8);
    }

    protected abstract String buildSearchUrl(String role, String location);

    protected abstract List<DiscoveredJobCandidate> parseSearchResults(WebDriver driver, String fallbackLocation);
}
