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
public class IndeedPortalAdapter extends AbstractSeleniumSearchAdapter {

    public IndeedPortalAdapter(
            SeleniumDriverFactory driverFactory,
            SecurityGateDetector gateDetector,
            PortalSessionConfigRepository repo,
            @Value("${app.discovery.selenium-live-search-enabled:false}") boolean liveSearchEnabled) {
        super(driverFactory, gateDetector, repo, liveSearchEnabled);
    }

    @Override
    public JobPortal getPortal() {
        return JobPortal.INDEED;
    }

    @Override
    protected String buildSearchUrl(String role, String location) {
        return "https://in.indeed.com/jobs?q=" + urlEncode(role) + "&l=" + urlEncode(location) + "&explvl=ENTRY_LEVEL";
    }

    @Override
    protected List<DiscoveredJobCandidate> parseSearchResults(WebDriver driver, String fallbackLocation) {
        List<DiscoveredJobCandidate> results = new ArrayList<>();
        List<WebElement> cards = driver.findElements(By.cssSelector(".job_seen_beacon"));
        for (WebElement card : cards) {
            try {
                WebElement linkEl = card.findElement(By.cssSelector("h2.jobTitle a"));
                String title = linkEl.getText().trim();
                String url = linkEl.getAttribute("href");
                String company = safeText(card, "[data-testid='company-name']");
                String location = safeText(card, "[data-testid='text-location']");
                String snippet = safeText(card, ".job-snippet");
                if (url != null && !title.isBlank()) {
                    results.add(new DiscoveredJobCandidate(
                            JobPortal.INDEED,
                            linkEl.getAttribute("data-jk"),
                            company.isBlank() ? "Indeed Employer" : company,
                            title,
                            location.isBlank() ? fallbackLocation : location,
                            url,
                            snippet,
                            null, 0.0, 1.0, null, null, false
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
