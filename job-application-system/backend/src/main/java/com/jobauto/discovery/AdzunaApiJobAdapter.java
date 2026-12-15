package com.jobauto.discovery;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobauto.enums.JobPortal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Official Adzuna India Job Search API adapter (enabled when ADZUNA_APP_ID & ADZUNA_APP_KEY are provided).
 */
@Component
public class AdzunaApiJobAdapter implements JobPortalAdapter {

    private static final Logger log = LoggerFactory.getLogger(AdzunaApiJobAdapter.class);

    private final String appId;
    private final String appKey;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    public AdzunaApiJobAdapter(
            @Value("${app.discovery.adzuna-app-id:}") String appId,
            @Value("${app.discovery.adzuna-app-key:}") String appKey,
            ObjectMapper objectMapper) {
        this.appId = appId;
        this.appKey = appKey;
        this.objectMapper = objectMapper;
        this.restClient = RestClient.builder()
                .requestFactory(new SimpleClientHttpRequestFactory())
                .build();
    }

    @Override
    public JobPortal getPortal() {
        return JobPortal.OTHER;
    }

    @Override
    public boolean isEnabled() {
        return appId != null && !appId.isBlank() && appKey != null && !appKey.isBlank();
    }

    @Override
    public List<DiscoveredJobCandidate> discoverJobs(List<String> roles, List<String> locations) {
        if (!isEnabled()) {
            return List.of();
        }
        List<DiscoveredJobCandidate> results = new ArrayList<>();
        for (String role : roles.stream().limit(2).toList()) {
            for (String location : locations.stream().limit(3).toList()) {
                try {
                    String url = "https://api.adzuna.com/v1/api/jobs/in/search/1?app_id="
                            + encode(appId) + "&app_key=" + encode(appKey)
                            + "&what=" + encode(role) + "&where=" + encode(location)
                            + "&results_per_page=10&content-type=application/json";
                    String json = restClient.get().uri(url).retrieve().body(String.class);
                    JsonNode root = objectMapper.readTree(json);
                    for (JsonNode item : root.path("results")) {
                        String title = item.path("title").asText("");
                        String company = item.path("company").path("display_name").asText("Employer");
                        String loc = item.path("location").path("display_name").asText(location);
                        String redirectUrl = item.path("redirect_url").asText("");
                        String desc = item.path("description").asText("");
                        String id = item.path("id").asText("");
                        if (!title.isBlank() && !redirectUrl.isBlank()) {
                            results.add(new DiscoveredJobCandidate(
                                    JobPortal.OTHER, id, company, title, loc, redirectUrl, desc,
                                    null, null, null, null, null, false
                            ));
                        }
                    }
                } catch (Exception e) {
                    log.warn("Adzuna API query failed for {} in {}: {}", role, location, e.getMessage());
                }
            }
        }
        return results;
    }

    private String encode(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }
}
