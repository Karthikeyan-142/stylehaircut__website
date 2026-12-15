package com.jobauto.discovery;

import com.jobauto.enums.JobPortal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Local sandbox job feed pointing to the app's own /mock-portal.html application form.
 * Includes eligible fresher Java jobs (Chennai, Coimbatore, Bengaluru, Salem) as well as
 * ineligible senior, non-IT, paid-registration, and duplicate jobs to exercise all filter rules.
 */
@Component
public class LocalSandboxPortalAdapter implements JobPortalAdapter {

    private final boolean enabled;
    private final String baseUrl;

    public LocalSandboxPortalAdapter(
            @Value("${app.discovery.local-sandbox-enabled:true}") boolean enabled,
            @Value("${app.base-url:http://localhost:8086}") String baseUrl) {
        this.enabled = enabled;
        this.baseUrl = baseUrl;
    }

    @Override
    public JobPortal getPortal() {
        return JobPortal.LOCAL_SANDBOX;
    }

    @Override
    public boolean isEnabled() {
        return enabled;
    }

    @Override
    public List<DiscoveredJobCandidate> discoverJobs(List<String> roles, List<String> locations) {
        if (!enabled) {
            return List.of();
        }
        return getCatalogJobs(baseUrl);
    }

    public List<DiscoveredJobCandidate> getCatalogJobs(String effectiveBaseUrl) {
        String root = (effectiveBaseUrl == null || effectiveBaseUrl.isBlank()) ? baseUrl : effectiveBaseUrl;
        return List.of(
                new DiscoveredJobCandidate(
                        JobPortal.NAUKRI,
                        "SANDBOX-NAUKRI-101",
                        "Zoho Corp Tech Campus",
                        "Java Developer - Fresher",
                        "Chennai, Tamil Nadu",
                        root + "/mock-portal.html?jobId=SANDBOX-NAUKRI-101&portal=NAUKRI",
                        "Hiring 2026 B.Tech / B.E graduates (AI & DS, CSE, IT) with strong Core Java, SQL, OOPs, and problem-solving skills. 0-1 years experience (Freshers welcome).",
                        "Java, SQL, OOPs, Python",
                        0.0, 1.0,
                        "B.Tech / B.E",
                        "2026",
                        false
                ),
                new DiscoveredJobCandidate(
                        JobPortal.LINKEDIN,
                        "SANDBOX-LI-102",
                        "Freshworks Engineering",
                        "Junior Software Developer",
                        "Chennai, Tamil Nadu",
                        root + "/mock-portal.html?jobId=SANDBOX-LI-102&portal=LINKEDIN",
                        "Entry-level Junior Software Developer for 2026 B.Tech graduates. Work on Java backend services, Spring Boot APIs, MySQL queries, and OOPs design patterns.",
                        "Java, SQL, OOPs, Spring Boot, MySQL",
                        0.0, 1.0,
                        "B.Tech / B.E",
                        "2026",
                        false
                ),
                new DiscoveredJobCandidate(
                        JobPortal.INDEED,
                        "SANDBOX-IND-103",
                        "Infosys Springboard Systems",
                        "Graduate Engineer Trainee",
                        "Coimbatore, Tamil Nadu",
                        root + "/mock-portal.html?jobId=SANDBOX-IND-103&portal=INDEED",
                        "Graduate Engineer Trainee (2026 Batch) in Coimbatore. B.Tech / B.E Artificial Intelligence & Data Science or CSE candidates with Java, SQL, OOPs, and Python basics.",
                        "Java, SQL, OOPs, Python",
                        0.0, 0.0,
                        "B.Tech / B.E - AI & Data Science / CSE",
                        "2026",
                        false
                ),
                new DiscoveredJobCandidate(
                        JobPortal.FOUNDIT,
                        "SANDBOX-FND-104",
                        "Bosch Global Software",
                        "Associate Software Engineer",
                        "Bengaluru, Karnataka",
                        root + "/mock-portal.html?jobId=SANDBOX-FND-104&portal=FOUNDIT",
                        "Associate Software Engineer (0-1 years) in Bengaluru. Requires Java, OOPs, SQL, Git, and Spring Boot basics. 2026 graduates eligible.",
                        "Java, OOPs, SQL, Spring Boot, Git",
                        0.0, 1.0,
                        "B.Tech / B.E",
                        "2026",
                        false
                ),
                new DiscoveredJobCandidate(
                        JobPortal.COMPANY_CAREER,
                        "SANDBOX-CC-105",
                        "Vee Technologies Digital",
                        "Java Backend Developer",
                        "Salem, Tamil Nadu",
                        root + "/mock-portal.html?jobId=SANDBOX-CC-105&portal=COMPANY_CAREER",
                        "Fresher Java Backend Developer role in Salem. Looking for 2026 B.Tech AI & DS / CS graduates proficient in Java, SQL, OOPs, and REST APIs.",
                        "Java, SQL, OOPs, REST API",
                        0.0, 1.0,
                        "B.Tech / B.E",
                        "2026",
                        false
                ),
                // Deliberately ineligible listings to validate strict filtering & deduplication
                new DiscoveredJobCandidate(
                        JobPortal.LINKEDIN,
                        "SANDBOX-REJ-201",
                        "CloudScale Systems",
                        "Senior Java Microservices Architect",
                        "Bengaluru, Karnataka",
                        root + "/mock-portal.html?jobId=SANDBOX-REJ-201",
                        "Looking for Senior Architect with 6-9 years of Java, Kafka, and Kubernetes experience.",
                        "Java, Kafka, Kubernetes",
                        6.0, 9.0,
                        "B.Tech",
                        "2018",
                        false
                ),
                new DiscoveredJobCandidate(
                        JobPortal.INDEED,
                        "SANDBOX-REJ-202",
                        "QuickVoice Connect",
                        "Telecaller & Voice Support Executive",
                        "Chennai, Tamil Nadu",
                        root + "/mock-portal.html?jobId=SANDBOX-REJ-202",
                        "Outbound customer voice support and telecalling role for any graduate.",
                        "Communication",
                        0.0, 1.0,
                        "Any Graduate",
                        null,
                        false
                ),
                new DiscoveredJobCandidate(
                        JobPortal.OTHER,
                        "SANDBOX-REJ-203",
                        "FastTrack Consultancy",
                        "Java Trainee - Guaranteed Placement",
                        "Coimbatore, Tamil Nadu",
                        root + "/mock-portal.html?jobId=SANDBOX-REJ-203",
                        "Pay registration fee of Rs. 2500 refundable deposit to apply for Java trainee role.",
                        "Java, SQL",
                        0.0, 1.0,
                        "B.Tech",
                        "2026",
                        true
                ),
                // Duplicate company + role from another URL to verify duplicate prevention
                new DiscoveredJobCandidate(
                        JobPortal.INDEED,
                        "SANDBOX-DUP-101",
                        "Zoho Corp Tech Campus",
                        "Java Developer - Fresher",
                        "Chennai",
                        root + "/mock-portal.html?jobId=SANDBOX-DUP-101",
                        "Duplicate listing for Zoho Java Developer - Fresher.",
                        "Java, SQL, OOPs",
                        0.0, 1.0,
                        "B.Tech",
                        "2026",
                        false
                )
        );
    }
}
