package com.jobauto.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobauto.entity.JobListing;
import com.jobauto.entity.ResumeProfile;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Pattern;

/**
 * Compares the user's verified resume profile with a job listing and produces a transparent
 * weighted match percentage (0-100%) based strictly on verified resume fields.
 */
@Service
public class ResumeMatchingService {

    private static final List<String> TRACKED_SKILLS = List.of(
            "Java", "SQL", "OOPs", "Python", "Spring Boot", "Spring", "Hibernate", "JPA",
            "JDBC", "REST API", "MySQL", "PostgreSQL", "HTML", "CSS", "JavaScript",
            "Git", "Maven", "Data Structures", "Algorithms", "Selenium", "JUnit", "Microservices"
    );

    private static final Map<String, List<String>> SKILL_SYNONYMS = Map.of(
            "Java", List.of("java", "core java", "java 8", "java 17", "java 20"),
            "SQL", List.of("sql", "mysql", "postgresql", "oracle sql", "pl/sql", "rdbms"),
            "OOPs", List.of("oops", "oop", "object oriented programming", "object-oriented"),
            "Python", List.of("python", "python basics"),
            "Spring Boot", List.of("spring boot", "springboot"),
            "JPA", List.of("jpa", "spring data jpa", "hibernate")
    );

    private final ObjectMapper objectMapper;

    public ResumeMatchingService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public void evaluateAndApplyMatch(JobListing job, ResumeProfile profile) {
        if (!job.isEligible()) {
            job.setMatchPercentage(0.0);
            job.setMatchedSkills("");
            job.setMissingSkills("");
            job.setMatchBreakdownJson("{\"eligible\":false}");
            return;
        }

        String resumeSkillsRaw = safeLower(profile.getTechnicalSkills());
        String resumeFullContext = (safeLower(profile.getTechnicalSkills()) + " "
                + safeLower(profile.getProjects()) + " "
                + safeLower(profile.getCertifications()) + " "
                + safeLower(profile.getEducation()) + " "
                + safeLower(profile.getSpecialization())).trim();

        String jobText = (safeLower(job.getJobTitle()) + " "
                + safeLower(job.getRequiredSkills()) + " "
                + safeLower(job.getDescription())).trim();

        // 1. Technical Skills Match (45 points)
        List<String> jobExpectedSkills = extractExpectedSkills(job);
        List<String> matched = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        for (String skill : jobExpectedSkills) {
            if (hasSkill(resumeSkillsRaw, skill) || hasSkill(safeLower(profile.getRawExtractedText()), skill)) {
                matched.add(skill);
            } else {
                missing.add(skill);
            }
        }

        double skillScore;
        if (jobExpectedSkills.isEmpty()) {
            skillScore = 30.0;
        } else {
            skillScore = 45.0 * ((double) matched.size() / jobExpectedSkills.size());
        }

        // 2. Education & Branch Match (15 points)
        double educationScore = computeEducationScore(profile, job);

        // 3. Graduation Year Match (15 points)
        double gradYearScore = computeGraduationYearScore(profile, job);

        // 4. Experience Eligibility Match (15 points)
        double expScore = computeExperienceScore(profile, job);

        // 5. Project & Role Alignment (10 points)
        double projectScore = computeProjectAndRoleScore(profile, resumeFullContext, jobText);

        double total = Math.min(100.0, Math.round((skillScore + educationScore + gradYearScore + expScore + projectScore) * 10.0) / 10.0);

        job.setMatchPercentage(total);
        job.setMatchedSkills(String.join(", ", matched));
        job.setMissingSkills(String.join(", ", missing));

        Map<String, Object> breakdown = new LinkedHashMap<>();
        breakdown.put("technicalSkillsScore", round1(skillScore));
        breakdown.put("technicalSkillsMax", 45.0);
        breakdown.put("educationScore", round1(educationScore));
        breakdown.put("educationMax", 15.0);
        breakdown.put("graduationYearScore", round1(gradYearScore));
        breakdown.put("graduationYearMax", 15.0);
        breakdown.put("experienceScore", round1(expScore));
        breakdown.put("experienceMax", 15.0);
        breakdown.put("projectAndRoleScore", round1(projectScore));
        breakdown.put("projectAndRoleMax", 10.0);
        breakdown.put("totalScore", total);

        try {
            job.setMatchBreakdownJson(objectMapper.writeValueAsString(breakdown));
        } catch (JsonProcessingException e) {
            job.setMatchBreakdownJson("{}");
        }
    }

    private List<String> extractExpectedSkills(JobListing job) {
        LinkedHashSet<String> expected = new LinkedHashSet<>();
        if (job.getRequiredSkills() != null && !job.getRequiredSkills().isBlank()) {
            for (String token : job.getRequiredSkills().split(",")) {
                String trimmed = token.trim();
                if (!trimmed.isEmpty()) {
                    expected.add(trimmed);
                }
            }
        }
        String combined = safeLower(job.getJobTitle()) + " " + safeLower(job.getDescription());
        for (String tracked : TRACKED_SKILLS) {
            if (hasSkill(combined, tracked) && expected.stream().noneMatch(e -> e.equalsIgnoreCase(tracked))) {
                expected.add(tracked);
            }
        }
        return new ArrayList<>(expected);
    }

    private boolean hasSkill(String text, String skill) {
        if (text == null || text.isBlank()) {
            return false;
        }
        List<String> variants = SKILL_SYNONYMS.getOrDefault(skill, List.of(skill.toLowerCase(Locale.ROOT)));
        for (String variant : variants) {
            Pattern p = Pattern.compile("(?i)(?:^|[^a-z0-9+#])" + Pattern.quote(variant) + "(?:$|[^a-z0-9+#])");
            if (p.matcher(text).find()) {
                return true;
            }
        }
        return Pattern.compile("(?i)(?:^|[^a-z0-9+#])" + Pattern.quote(skill.toLowerCase(Locale.ROOT)) + "(?:$|[^a-z0-9+#])")
                .matcher(text).find();
    }

    private double computeEducationScore(ResumeProfile profile, JobListing job) {
        String eduReq = safeLower(job.getEducationRequirement()) + " " + safeLower(job.getDescription());
        String userEdu = safeLower(profile.getEducation());
        String userSpec = safeLower(profile.getSpecialization());

        if (eduReq.isBlank() || eduReq.contains("any graduate") || eduReq.contains("b.tech") || eduReq.contains("b.e")) {
            if (userEdu.contains("b.tech") || userEdu.contains("b.e")) {
                if (eduReq.contains("ai") || eduReq.contains("data science") || userSpec.contains("artificial intelligence")) {
                    return 15.0;
                }
                return 14.0;
            }
            return 10.0;
        }
        if (eduReq.contains("computer science") || eduReq.contains("it")) {
            return userSpec.contains("artificial intelligence") || userSpec.contains("computer") ? 14.0 : 11.0;
        }
        return 12.0;
    }

    private double computeGraduationYearScore(ResumeProfile profile, JobListing job) {
        String gradReq = safeLower(job.getGraduationYearRequirement()) + " " + safeLower(job.getDescription());
        String userGrad = profile.getGraduationYear() != null ? String.valueOf(profile.getGraduationYear()) : "2026";
        if (gradReq.contains(userGrad)) {
            return 15.0;
        }
        if (gradReq.contains("fresher") || gradReq.contains("recent graduate") || !gradReq.matches(".*20(1[89]|2[0-5]).*")) {
            return 13.0;
        }
        return 8.0;
    }

    private double computeExperienceScore(ResumeProfile profile, JobListing job) {
        double userExp = profile.getExperienceYears() != null ? profile.getExperienceYears() : 0.0;
        double minExp = job.getMinExperienceYears() != null ? job.getMinExperienceYears() : 0.0;
        if (minExp <= userExp || minExp == 0.0) {
            return 15.0;
        }
        if (minExp <= 1.0) {
            return 12.0;
        }
        return 4.0;
    }

    private double computeProjectAndRoleScore(ResumeProfile profile, String resumeContext, String jobText) {
        double score = 0.0;
        if (profile.getProjects() != null && !profile.getProjects().isBlank()) {
            score += 4.0;
            String[] projectTokens = safeLower(profile.getProjects()).split("[^a-z0-9]+");
            int hits = 0;
            for (String token : projectTokens) {
                if (token.length() > 3 && jobText.contains(token)) {
                    hits++;
                    if (hits >= 3) break;
                }
            }
            score += Math.min(3.0, hits);
        }
        if (profile.getPreferredRoles() != null) {
            for (String role : profile.getPreferredRoles().split(",")) {
                String cleanRole = role.trim().toLowerCase(Locale.ROOT);
                if (!cleanRole.isEmpty() && jobText.contains(cleanRole)) {
                    score += 3.0;
                    break;
                }
            }
        }
        if (resumeContext.contains("java") && jobText.contains("java")) {
            score = Math.max(score, 6.0);
        }
        return Math.min(10.0, score);
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private String safeLower(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT);
    }
}
