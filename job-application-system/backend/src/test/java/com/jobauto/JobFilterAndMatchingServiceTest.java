package com.jobauto;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobauto.discovery.DiscoveredJobCandidate;
import com.jobauto.entity.JobListing;
import com.jobauto.entity.ResumeProfile;
import com.jobauto.enums.JobFilterStatus;
import com.jobauto.enums.JobPortal;
import com.jobauto.service.JobFilterService;
import com.jobauto.service.ResumeMatchingService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JobFilterAndMatchingServiceTest {

    private final JobFilterService filterService = new JobFilterService();
    private final ResumeMatchingService matchingService = new ResumeMatchingService(new ObjectMapper());

    private ResumeProfile sampleProfile() {
        ResumeProfile p = new ResumeProfile();
        p.setEducation("B.Tech");
        p.setSpecialization("Artificial Intelligence and Data Science");
        p.setGraduationYear(2026);
        p.setExperienceYears(0.0);
        p.setTechnicalSkills("Java, SQL, OOPs, Python");
        p.setProjects("Java Backend Inventory System using SQL and OOPs");
        p.setPreferredRoles("Java Developer, Junior Software Developer, Java Backend Developer");
        return p;
    }

    @Test
    void filtersEligibleAndExcludesSeniorNonItAndPaidJobs() {
        ResumeProfile profile = sampleProfile();

        DiscoveredJobCandidate eligibleJob = new DiscoveredJobCandidate(
                JobPortal.NAUKRI, "1", "Zoho Corp", "Java Developer - Fresher", "Chennai",
                "https://example.com/1", "2026 B.Tech graduates with Java, SQL, OOPs. 0-1 years.",
                "Java, SQL, OOPs", 0.0, 1.0, "B.Tech / B.E", "2026", false
        );
        JobFilterService.FilterDecision ok = filterService.evaluate(eligibleJob, profile);
        assertTrue(ok.eligible());
        assertEquals(JobFilterStatus.ELIGIBLE, ok.status());

        DiscoveredJobCandidate seniorJob = new DiscoveredJobCandidate(
                JobPortal.LINKEDIN, "2", "BigTech", "Senior Java Developer", "Bengaluru",
                "https://example.com/2", "Requires 5+ years Java experience.",
                "Java, Spring Boot", 5.0, 8.0, "B.Tech", null, false
        );
        JobFilterService.FilterDecision rejSenior = filterService.evaluate(seniorJob, profile);
        assertFalse(rejSenior.eligible());
        assertTrue(rejSenior.rejectionReason().contains("Senior"));

        DiscoveredJobCandidate nonItJob = new DiscoveredJobCandidate(
                JobPortal.INDEED, "3", "VoiceCall", "Telecaller Executive", "Coimbatore",
                "https://example.com/3", "Outbound customer calling",
                "Communication", 0.0, 1.0, "Any", null, false
        );
        assertFalse(filterService.evaluate(nonItJob, profile).eligible());

        DiscoveredJobCandidate paidJob = new DiscoveredJobCandidate(
                JobPortal.OTHER, "4", "ScamConsultancy", "Java Trainee", "Salem",
                "https://example.com/4", "Pay registration fee of Rs. 2000 to apply",
                "Java, SQL", 0.0, 1.0, "B.Tech", "2026", false
        );
        JobFilterService.FilterDecision rejPaid = filterService.evaluate(paidJob, profile);
        assertFalse(rejPaid.eligible());
        assertTrue(rejPaid.requiresPayment());
    }

    @Test
    void calculatesHigherMatchScoreForRelevantJavaSqlOopsJob() {
        ResumeProfile profile = sampleProfile();

        JobListing highMatch = new JobListing();
        highMatch.setEligible(true);
        highMatch.setJobTitle("Java Developer - Fresher");
        highMatch.setRequiredSkills("Java, SQL, OOPs, Python");
        highMatch.setDescription("Looking for 2026 B.Tech AI & DS fresher with Java, SQL, OOPs.");
        highMatch.setEducationRequirement("B.Tech");
        highMatch.setGraduationYearRequirement("2026");
        highMatch.setMinExperienceYears(0.0);

        JobListing partialMatch = new JobListing();
        partialMatch.setEligible(true);
        partialMatch.setJobTitle("Junior Software Developer");
        partialMatch.setRequiredSkills("Java, Spring Boot, Docker, Kubernetes, AWS");
        partialMatch.setDescription("Entry level Java developer with Docker and AWS.");
        partialMatch.setEducationRequirement("B.Tech");
        partialMatch.setGraduationYearRequirement("2026");
        partialMatch.setMinExperienceYears(0.0);

        matchingService.evaluateAndApplyMatch(highMatch, profile);
        matchingService.evaluateAndApplyMatch(partialMatch, profile);

        assertTrue(highMatch.getMatchPercentage() > 80.0);
        assertTrue(highMatch.getMatchPercentage() > partialMatch.getMatchPercentage());
        assertTrue(partialMatch.getMissingSkills().contains("Docker"));
    }
}
