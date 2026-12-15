package com.jobauto.service;

import com.jobauto.discovery.DiscoveredJobCandidate;
import com.jobauto.entity.ResumeProfile;
import com.jobauto.enums.JobFilterStatus;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Strictly filters discovered job listings for Fresher / Entry-Level B.Tech Java candidates.
 * Excludes senior roles, mandatory experience > 1 yr, non-IT roles, payment-gated postings,
 * suspicious scam postings, and ineligible batch restrictions.
 */
@Service
public class JobFilterService {

    private static final List<String> SENIOR_KEYWORDS = List.of(
            "senior", "sr.", "sr ", "staff engineer", "principal", "lead ", "tech lead",
            "team lead", "architect", "manager", "director", "vp ", "sde-2", "sde 2",
            "sde-3", "sde 3", "developer ii", "developer iii", "engineer ii", "engineer iii"
    );

    private static final List<String> NON_IT_KEYWORDS = List.of(
            "telecaller", "bpo", "voice process", "customer support executive", "sales executive",
            "field sales", "business development executive", "delivery partner", "driver",
            "staff nurse", "medical coder", "chartered accountant", "hr recruiter",
            "mechanical maintenance", "civil site engineer", "digital marketing executive",
            "store manager", "cashier"
    );

    private static final List<String> PAYMENT_SCAM_KEYWORDS = List.of(
            "registration fee", "security deposit", "training fee required", "pay to apply",
            "application fee", "refundable deposit", "processing fee", "pay rs.", "pay ₹",
            "guaranteed job after payment"
    );

    private static final List<String> SUSPICIOUS_KEYWORDS = List.of(
            "earn 50,000 daily", "earn 1 lakh weekly", "no interview direct joining",
            "whatsapp only for job", "telegram hr", "send aadhaar and pan on whatsapp",
            "part time typing job", "data entry daily payout"
    );

    private static final List<String> IT_RELEVANCE_KEYWORDS = List.of(
            "java", "sql", "oops", "oop", "spring", "backend", "full stack", "fullstack",
            "software developer", "software engineer", "associate software", "graduate engineer trainee",
            "junior developer", "fresher", "entry level", "programmer", "jdbc", "jpa", "hibernate"
    );

    private static final Pattern EXP_RANGE_PATTERN = Pattern.compile(
            "(\\d+(?:\\.\\d+)?)\\s*(?:-|to)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:years?|yrs?)", Pattern.CASE_INSENSITIVE);
    private static final Pattern MIN_EXP_PATTERN = Pattern.compile(
            "(?:minimum|min|at\\s+least|requires?)\\s+(\\d+(?:\\.\\d+)?)\\s*\\+?\\s*(?:years?|yrs?)", Pattern.CASE_INSENSITIVE);
    private static final Pattern PLUS_EXP_PATTERN = Pattern.compile(
            "\\b(\\d+(?:\\.\\d+)?)\\s*\\+\\s*(?:years?|yrs?)\\b", Pattern.CASE_INSENSITIVE);

    public record FilterDecision(
            boolean eligible,
            JobFilterStatus status,
            boolean requiresPayment,
            boolean suspicious,
            Double parsedMinExp,
            Double parsedMaxExp,
            String rejectionReason
    ) {}

    public String buildDedupKey(String companyName, String jobTitle) {
        String normCompany = normalizeToken(companyName);
        String normTitle = normalizeToken(jobTitle);
        return normCompany + "::" + normTitle;
    }

    public String normalizeToken(String input) {
        if (input == null) {
            return "";
        }
        return input.toLowerCase(Locale.ROOT)
                .replaceAll("\\b(pvt|ltd|limited|private|inc|corp|llc|llp|technologies|solutions)\\b", "")
                .replaceAll("[^a-z0-9]", "")
                .trim();
    }

    public FilterDecision evaluate(DiscoveredJobCandidate job, ResumeProfile profile) {
        String title = safeLower(job.jobTitle());
        String desc = safeLower(job.description());
        String skills = safeLower(job.requiredSkills());
        String edu = safeLower(job.educationRequirement());
        String grad = safeLower(job.graduationYearRequirement());
        String combined = title + " " + desc + " " + skills + " " + edu + " " + grad;

        // 1. Payment required check
        boolean paymentDetected = job.requiresPayment() || containsAny(combined, PAYMENT_SCAM_KEYWORDS);
        if (paymentDetected) {
            return new FilterDecision(false, JobFilterStatus.REJECTED, true, true,
                    job.minExperienceYears(), job.maxExperienceYears(),
                    "Excluded: Job posting requires payment or fee to apply.");
        }

        // 2. Suspicious posting check
        if (containsAny(combined, SUSPICIOUS_KEYWORDS)) {
            return new FilterDecision(false, JobFilterStatus.REJECTED, false, true,
                    job.minExperienceYears(), job.maxExperienceYears(),
                    "Excluded: Suspicious job posting pattern detected.");
        }

        // 3. Senior title check
        for (String kw : SENIOR_KEYWORDS) {
            if (title.contains(kw)) {
                return new FilterDecision(false, JobFilterStatus.REJECTED, false, false,
                        job.minExperienceYears(), job.maxExperienceYears(),
                        "Excluded: Senior/Lead position (" + kw.trim() + ") not suitable for fresher profile.");
            }
        }

        // 4. Non-IT role check
        boolean hasItSignal = containsAny(combined, IT_RELEVANCE_KEYWORDS);
        for (String nonIt : NON_IT_KEYWORDS) {
            if (title.contains(nonIt) || (!hasItSignal && desc.contains(nonIt))) {
                return new FilterDecision(false, JobFilterStatus.REJECTED, false, false,
                        job.minExperienceYears(), job.maxExperienceYears(),
                        "Excluded: Irrelevant non-IT role (" + nonIt + ").");
            }
        }

        if (!hasItSignal) {
            return new FilterDecision(false, JobFilterStatus.REJECTED, false, false,
                    job.minExperienceYears(), job.maxExperienceYears(),
                    "Excluded: Lacks Java/SQL/OOPs/Software Engineering relevance.");
        }

        // 5. Experience eligibility check (0-1 years preferred)
        Double minExp = job.minExperienceYears();
        Double maxExp = job.maxExperienceYears();
        if (minExp == null) {
            ExperienceBounds parsed = parseExperience(combined);
            minExp = parsed.min();
            if (maxExp == null) {
                maxExp = parsed.max();
            }
        }
        double candidateExp = profile != null && profile.getExperienceYears() != null ? profile.getExperienceYears() : 0.0;
        if (minExp != null && minExp > Math.max(1.0, candidateExp)) {
            return new FilterDecision(false, JobFilterStatus.REJECTED, false, false,
                    minExp, maxExp,
                    "Excluded: Requires minimum " + minExp + " years professional experience (candidate has " + candidateExp + " yrs).");
        }

        // 6. Education exclusion check
        if ((edu.contains("phd") || edu.contains("mba only") || edu.contains("ca mandatory") || edu.contains("mbbs"))
                && !edu.contains("b.tech") && !edu.contains("b.e")) {
            return new FilterDecision(false, JobFilterStatus.REJECTED, false, false,
                    minExp, maxExp,
                    "Excluded: Education requirement incompatible with B.Tech / B.E.");
        }

        // 7. Graduation year exclusion check
        Integer gradYear = profile != null && profile.getGraduationYear() != null ? profile.getGraduationYear() : 2026;
        if (!grad.isBlank() && grad.contains("only")) {
            String yrStr = String.valueOf(gradYear);
            if (!grad.contains(yrStr) && grad.matches(".*20(1[89]|2[0-5]).*")) {
                return new FilterDecision(false, JobFilterStatus.REJECTED, false, false,
                        minExp, maxExp,
                        "Excluded: Restricted to older graduation batch (" + job.graduationYearRequirement() + "), excludes " + gradYear + ".");
            }
        }

        return new FilterDecision(true, JobFilterStatus.ELIGIBLE, false, false, minExp, maxExp, null);
    }

    private record ExperienceBounds(Double min, Double max) {}

    private ExperienceBounds parseExperience(String text) {
        Matcher range = EXP_RANGE_PATTERN.matcher(text);
        if (range.find()) {
            return new ExperienceBounds(Double.parseDouble(range.group(1)), Double.parseDouble(range.group(2)));
        }
        Matcher minMatcher = MIN_EXP_PATTERN.matcher(text);
        if (minMatcher.find()) {
            double val = Double.parseDouble(minMatcher.group(1));
            return new ExperienceBounds(val, null);
        }
        Matcher plusMatcher = PLUS_EXP_PATTERN.matcher(text);
        if (plusMatcher.find()) {
            double val = Double.parseDouble(plusMatcher.group(1));
            return new ExperienceBounds(val, null);
        }
        if (text.contains("fresher") || text.contains("0-1") || text.contains("entry level") || text.contains("graduate engineer trainee")) {
            return new ExperienceBounds(0.0, 1.0);
        }
        return new ExperienceBounds(0.0, 1.0);
    }

    private boolean containsAny(String haystack, List<String> needles) {
        for (String n : needles) {
            if (haystack.contains(n)) {
                return true;
            }
        }
        return false;
    }

    private String safeLower(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT);
    }
}
