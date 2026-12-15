package com.jobauto.discovery;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobauto.enums.JobPortal;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Permitted HTTP/HTML + Schema.org JSON-LD parser for direct company career URLs.
 */
@Component
public class CompanyCareerAdapter implements JobPortalAdapter {

    private final ObjectMapper objectMapper;

    public CompanyCareerAdapter(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public JobPortal getPortal() {
        return JobPortal.COMPANY_CAREER;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }

    @Override
    public List<DiscoveredJobCandidate> discoverJobs(List<String> roles, List<String> locations) {
        // Direct company career URLs are imported on demand via parseDirectUrl()
        return List.of();
    }

    public DiscoveredJobCandidate parseDirectUrl(String jobUrl, JobPortal portalOverride) throws Exception {
        Document doc = Jsoup.connect(jobUrl)
                .userAgent("Mozilla/5.0 (compatible; JobApplicationAssistant/1.0)")
                .timeout(10000)
                .get();

        // Check Schema.org JSON-LD JobPosting metadata first
        for (Element script : doc.select("script[type='application/ld+json']")) {
            try {
                JsonNode node = objectMapper.readTree(script.data());
                if ("JobPosting".equalsIgnoreCase(node.path("@type").asText())) {
                    String title = node.path("title").asText(doc.title());
                    String company = node.path("hiringOrganization").path("name").asText("Company Career Portal");
                    String location = node.path("jobLocation").path("address").path("addressLocality").asText("India");
                    String desc = Jsoup.parse(node.path("description").asText("")).text();
                    return new DiscoveredJobCandidate(
                            portalOverride != null ? portalOverride : JobPortal.COMPANY_CAREER,
                            null, company, title, location, jobUrl, desc,
                            null, null, null, null, null, false
                    );
                }
            } catch (Exception ignored) {}
        }

        String title = doc.select("h1").text();
        if (title.isBlank()) {
            title = doc.title();
        }
        String bodyText = doc.body() != null ? doc.body().text() : "";
        if (bodyText.length() > 4000) {
            bodyText = bodyText.substring(0, 4000);
        }
        return new DiscoveredJobCandidate(
                portalOverride != null ? portalOverride : JobPortal.COMPANY_CAREER,
                null, "Company Career Site", title, "India", jobUrl, bodyText,
                null, null, null, null, null, false
        );
    }
}
