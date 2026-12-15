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
public class FounditPortalAdapter extends AbstractSeleniumSearchAdapter {

    public FounditPortalAdapter(
            SeleniumDriverFactory driverFactory,
            SecurityGateDetector gateDetector,
            PortalSessionConfigRepository repo,
            @Value("${app.discovery.selenium-live-search-enabled:false}") boolean liveSearchEnabled) {
        super(driverFactory, gateDetector, repo, liveSearchEnabled);
    }

    @Override
    public JobPortal getPortal() {
        return JobPortal.FOUNDIT;
    }

    @Override
    protected String buildSearchUrl(String role, String location) {
        return "https://www.foundit.in/srp/results?query=" + urlEncode(role)
                + "&locations=" + urlEncode(location) + "&experienceRanges=0~1";
    }

    @Override
    protected List<DiscoveredJobCandidate> parseSearchResults(WebDriver driver, String fallbackLocation) {
        List<DiscoveredJobCandidate> results = new ArrayList<>();
        List<WebElement> cards = driver.findElements(By.cssSelector(".srpResultCardContainer, .cardContainer"));
        for (WebElement card : cards) {
            try {
                WebElement titleEl = card.findElement(By.cssSelector(".jobTitle a, .job-title"));
                String title = titleEl.getText().trim();
                String url = titleEl.getAttribute("href");
                String company = safeText(card, ".companyName");
                String location = safeText(card, ".details.location");
                if (url != null && !title.isBlank()) {
                    results.add(new DiscoveredJobCandidate(
                            JobPortal.FOUNDIT,
                            null,
                            company.isBlank() ? "Foundit Employer" : company,
                            title,
                            location.isBlank() ? fallbackLocation : location,
                            url,
                            title + " via Foundit",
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
