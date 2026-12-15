package com.jobauto.discovery;

import com.jobauto.automation.SecurityGateDetector;
import com.jobauto.automation.SeleniumDriverFactory;
import com.jobauto.enums.JobPortal;
import com.jobauto.repository.PortalSessionConfigRepository;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class LinkedInPortalAdapter extends AbstractSeleniumSearchAdapter {

    public LinkedInPortalAdapter(
            SeleniumDriverFactory driverFactory,
            SecurityGateDetector gateDetector,
            PortalSessionConfigRepository repo,
            @Value("${app.discovery.selenium-live-search-enabled:false}") boolean liveSearchEnabled) {
        super(driverFactory, gateDetector, repo, liveSearchEnabled);
    }

    @Override
    public JobPortal getPortal() {
        return JobPortal.LINKEDIN;
    }

    @Override
    protected String buildSearchUrl(String role, String location) {
        return "https://www.linkedin.com/jobs/search/?keywords=" + urlEncode(role)
                + "&location=" + urlEncode(location + ", India") + "&f_E=1%2C2";
    }

    @Override
    protected List<DiscoveredJobCandidate> parseSearchResults(WebDriver driver, String fallbackLocation) {
        List<DiscoveredJobCandidate> results = new ArrayList<>();
        List<WebElement> cards = driver.findElements(By.cssSelector(".job-card-container, .base-card"));
        for (WebElement card : cards) {
            try {
                WebElement linkEl = card.findElement(By.cssSelector("a.job-card-list__title, a.base-card__full-link"));
                String title = linkEl.getText().trim();
                String url = linkEl.getAttribute("href");
                String company = safeText(card, ".job-card-container__primary-description, .base-search-card__subtitle");
                String location = safeText(card, ".job-card-container__metadata-item, .job-search-card__location");
                if (url != null && !title.isBlank()) {
                    results.add(new DiscoveredJobCandidate(
                            JobPortal.LINKEDIN,
                            card.getAttribute("data-job-id"),
                            company.isBlank() ? "LinkedIn Employer" : company,
                            title,
                            location.isBlank() ? fallbackLocation : location,
                            url,
                            title + " entry level role via LinkedIn",
                            null, 0.0, 1.0, "B.Tech / B.E", "2026", false
                    ));
                }
            } catch (Exception ignored) {}
        }
        return results;
    }

    private String safeText(WebElement parent, String css) {
        List<WebElement> els = parent.findElements(By.cssSelector(css));
        return els.isEmpty() ? "" : els.get(0).getText().trim();
    }
}
