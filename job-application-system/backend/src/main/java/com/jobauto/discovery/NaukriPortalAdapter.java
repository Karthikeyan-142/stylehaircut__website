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
public class NaukriPortalAdapter extends AbstractSeleniumSearchAdapter {

    public NaukriPortalAdapter(
            SeleniumDriverFactory driverFactory,
            SecurityGateDetector gateDetector,
            PortalSessionConfigRepository repo,
            @Value("${app.discovery.selenium-live-search-enabled:false}") boolean liveSearchEnabled) {
        super(driverFactory, gateDetector, repo, liveSearchEnabled);
    }

    @Override
    public JobPortal getPortal() {
        return JobPortal.NAUKRI;
    }

    @Override
    protected String buildSearchUrl(String role, String location) {
        String roleSlug = role.toLowerCase().replaceAll("[^a-z0-9]+", "-");
        String locSlug = location.toLowerCase().replaceAll("[^a-z0-9]+", "-");
        return "https://www.naukri.com/" + roleSlug + "-jobs-in-" + locSlug + "?experience=0";
    }

    @Override
    protected List<DiscoveredJobCandidate> parseSearchResults(WebDriver driver, String fallbackLocation) {
        List<DiscoveredJobCandidate> results = new ArrayList<>();
        List<WebElement> cards = driver.findElements(By.cssSelector(".srp-jobtuple-wrapper, .cust-job-tuple"));
        for (WebElement card : cards) {
            try {
                WebElement titleEl = card.findElement(By.cssSelector("a.title"));
                String title = titleEl.getText().trim();
                String url = titleEl.getAttribute("href");
                String company = safeText(card, "a.comp-name, .comp-name");
                String location = safeText(card, ".locWdth, .loc");
                String exp = safeText(card, ".expwdth, .exp");
                String desc = safeText(card, ".job-desc");
                if (url != null && !title.isBlank()) {
                    results.add(new DiscoveredJobCandidate(
                            JobPortal.NAUKRI,
                            card.getAttribute("data-job-id"),
                            company.isBlank() ? "Naukri Employer" : company,
                            title,
                            location.isBlank() ? fallbackLocation : location,
                            url,
                            desc + " Experience: " + exp,
                            null, null, null, "B.Tech / B.E", "2026", false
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
