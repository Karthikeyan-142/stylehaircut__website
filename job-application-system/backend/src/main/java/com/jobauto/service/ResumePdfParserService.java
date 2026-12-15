package com.jobauto.service;

import com.jobauto.exception.BadRequestException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Extracts structured information strictly from uploaded PDF text using Apache PDFBox.
 * Never fabricates or invents skills, experience, or qualifications absent from the PDF.
 */
@Service
public class ResumePdfParserService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}");
    private static final Pattern INDIAN_PHONE_PATTERN = Pattern.compile("(?:(\\+91)[\\s-]?)?([6-9][0-9]{9})\\b");
    private static final Pattern GENERIC_PHONE_PATTERN = Pattern.compile("(\\+[0-9]{1,3})?[\\s-]?([0-9][0-9\\s-]{7,13}[0-9])");
    private static final Pattern GRAD_YEAR_PATTERN = Pattern.compile("\\b(20[1-3][0-9])\\b");
    private static final Pattern EXP_YEARS_PATTERN = Pattern.compile("(\\d+(?:\\.\\d+)?)\\s*\\+?\\s*(?:years?|yrs?)\\s+(?:of\\s+)?experience", Pattern.CASE_INSENSITIVE);

    private static final List<String> KNOWN_SKILLS = List.of(
            "Java", "Core Java", "SQL", "MySQL", "PostgreSQL", "Oracle SQL", "OOPs", "OOP",
            "Object Oriented Programming", "Python", "Spring Boot", "Spring", "Spring Data JPA",
            "Hibernate", "JPA", "JDBC", "Servlet", "JSP", "REST API", "Microservices",
            "HTML", "CSS", "JavaScript", "TypeScript", "React", "Angular", "Node.js",
            "Git", "GitHub", "Maven", "Gradle", "Docker", "Kubernetes", "AWS",
            "Data Structures", "Algorithms", "DSA", "Machine Learning", "Data Science",
            "Artificial Intelligence", "Pandas", "NumPy", "C", "C++", "Linux", "JUnit", "Selenium"
    );

    private static final List<String> KNOWN_CITIES = List.of(
            "Chennai", "Coimbatore", "Bengaluru", "Bangalore", "Salem", "Erode", "Madurai",
            "Tiruchirappalli", "Trichy", "Hyderabad", "Pune", "Mumbai", "Noida", "Gurugram",
            "Delhi", "Kochi", "Thiruvananthapuram", "Hosur", "Vellore", "Tiruppur"
    );

    public record ParsedResumeData(
            String rawText,
            String fullName,
            String email,
            String mobileNumber,
            String countryCode,
            String currentCity,
            String education,
            String specialization,
            String collegeName,
            Integer graduationYear,
            String experienceLabel,
            Double experienceYears,
            String technicalSkills,
            String certifications,
            String projects,
            String experienceDetails
    ) {}

    public String extractTextFromPdf(byte[] pdfBytes) {
        if (pdfBytes == null || pdfBytes.length < 5) {
            throw new BadRequestException("Uploaded file is empty or invalid.");
        }
        String header = new String(pdfBytes, 0, Math.min(pdfBytes.length, 5), StandardCharsets.US_ASCII);
        if (!header.startsWith("%PDF-")) {
            throw new BadRequestException("Invalid file format. Only genuine PDF files are supported.");
        }
        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            String text = stripper.getText(document);
            if (text == null || text.isBlank()) {
                throw new BadRequestException("Could not extract readable text from the PDF. Please upload a text-based PDF resume.");
            }
            return text.replace("\r\n", "\n").replace("\r", "\n").trim();
        } catch (BadRequestException e) {
            throw e;
        } catch (IOException e) {
            throw new BadRequestException("Failed to read PDF file: " + e.getMessage());
        }
    }

    public ParsedResumeData parsePdfBytes(byte[] pdfBytes) {
        String rawText = extractTextFromPdf(pdfBytes);
        return parseText(rawText);
    }

    public ParsedResumeData parseText(String rawText) {
        List<String> lines = Arrays.stream(rawText.split("\n"))
                .map(String::trim)
                .filter(l -> !l.isEmpty())
                .toList();

        String email = extractFirstMatch(EMAIL_PATTERN, rawText, 0);

        String countryCode = "+91";
        String mobileNumber = null;
        Matcher indianPhoneMatcher = INDIAN_PHONE_PATTERN.matcher(rawText);
        if (indianPhoneMatcher.find()) {
            if (indianPhoneMatcher.group(1) != null) {
                countryCode = indianPhoneMatcher.group(1);
            }
            mobileNumber = indianPhoneMatcher.group(2);
        } else {
            Matcher genericMatcher = GENERIC_PHONE_PATTERN.matcher(rawText);
            if (genericMatcher.find()) {
                if (genericMatcher.group(1) != null) {
                    countryCode = genericMatcher.group(1);
                }
                mobileNumber = genericMatcher.group(2).replaceAll("[^0-9]", "");
            }
        }

        String fullName = extractFullName(lines, email);
        String currentCity = extractCity(rawText, lines);

        Map<String, String> sections = splitSections(lines);
        String educationBlock = sections.getOrDefault("EDUCATION", rawText);
        String skillsBlock = sections.getOrDefault("SKILLS", "");
        String certsBlock = sections.getOrDefault("CERTIFICATIONS", null);
        String projectsBlock = sections.getOrDefault("PROJECTS", null);
        String expBlock = sections.getOrDefault("EXPERIENCE", null);

        String education = extractEducation(educationBlock);
        String specialization = extractSpecialization(educationBlock);
        String collegeName = extractCollegeName(educationBlock);
        Integer graduationYear = extractGraduationYear(educationBlock, rawText);
        String technicalSkills = extractSkills(skillsBlock.isBlank() ? rawText : skillsBlock + "\n" + rawText);

        Double experienceYears = 0.0;
        String experienceLabel = "Fresher";
        Matcher expMatcher = EXP_YEARS_PATTERN.matcher(rawText);
        if (expMatcher.find()) {
            experienceYears = Double.parseDouble(expMatcher.group(1));
            experienceLabel = experienceYears == 0.0 ? "Fresher" : experienceYears + " Years";
        } else if (expBlock != null && !expBlock.toLowerCase().contains("fresher")
                && (expBlock.toLowerCase().contains("software developer") || expBlock.toLowerCase().contains("engineer"))) {
            experienceLabel = "Entry Level / Internship";
        }

        return new ParsedResumeData(
                rawText,
                fullName,
                email,
                mobileNumber,
                countryCode,
                currentCity,
                education,
                specialization,
                collegeName,
                graduationYear,
                experienceLabel,
                experienceYears,
                technicalSkills,
                certsBlock,
                projectsBlock,
                expBlock
        );
    }

    private String extractFullName(List<String> lines, String email) {
        Set<String> ignored = Set.of("resume", "curriculum vitae", "cv", "profile", "summary", "objective", "contact");
        for (int i = 0; i < Math.min(lines.size(), 6); i++) {
            String line = lines.get(i);
            String lower = line.toLowerCase();
            if (ignored.contains(lower)) {
                continue;
            }
            if (email != null && line.contains(email)) {
                String beforeEmail = line.substring(0, line.indexOf(email)).replaceAll("[|,-]+$", "").trim();
                if (looksLikePersonName(beforeEmail)) {
                    return beforeEmail;
                }
                continue;
            }
            if (looksLikePersonName(line)) {
                return line;
            }
        }
        return null;
    }

    private boolean looksLikePersonName(String line) {
        if (line == null || line.length() < 3 || line.length() > 60) {
            return false;
        }
        if (line.contains("@") || line.matches(".*\\d{4,}.*") || line.toLowerCase().contains("http")) {
            return false;
        }
        return line.matches("^[A-Za-z][A-Za-z .'-]{1,58}$");
    }

    private String extractCity(String rawText, List<String> lines) {
        for (String line : lines) {
            String lower = line.toLowerCase();
            if (lower.startsWith("city:") || lower.startsWith("location:") || lower.startsWith("address:") || lower.startsWith("current city:")) {
                String value = line.substring(line.indexOf(':') + 1).trim();
                for (String city : KNOWN_CITIES) {
                    if (value.toLowerCase().contains(city.toLowerCase())) {
                        return city;
                    }
                }
                if (!value.isEmpty()) {
                    return value.split(",")[0].trim();
                }
            }
        }
        for (String city : KNOWN_CITIES) {
            Pattern p = Pattern.compile("\\b" + Pattern.quote(city) + "\\b", Pattern.CASE_INSENSITIVE);
            if (p.matcher(rawText).find()) {
                return city;
            }
        }
        return null;
    }

    private Map<String, String> splitSections(List<String> lines) {
        Map<String, StringBuilder> builders = new LinkedHashMap<>();
        String currentSection = "HEADER";
        builders.put(currentSection, new StringBuilder());

        for (String line : lines) {
            String detected = detectSectionHeader(line);
            if (detected != null) {
                currentSection = detected;
                builders.putIfAbsent(currentSection, new StringBuilder());
                int colonIdx = line.indexOf(':');
                if (colonIdx > 0 && colonIdx < line.length() - 1) {
                    builders.get(currentSection).append(line.substring(colonIdx + 1).trim()).append("\n");
                }
            } else {
                builders.get(currentSection).append(line).append("\n");
            }
        }

        Map<String, String> result = new LinkedHashMap<>();
        for (var entry : builders.entrySet()) {
            String val = entry.getValue().toString().trim();
            if (!val.isEmpty()) {
                result.put(entry.getKey(), val);
            }
        }
        return result;
    }

    private String detectSectionHeader(String line) {
        String normalized = line.replace(":", "").trim().toUpperCase();
        if (normalized.length() > 45) {
            return null;
        }
        if (normalized.matches("^(EDUCATION|ACADEMIC QUALIFICATION|ACADEMIC DETAILS|QUALIFICATION)S?$")) {
            return "EDUCATION";
        }
        if (normalized.matches("^(TECHNICAL )?SKILLS?( SUMMARY)?$") || normalized.startsWith("TECHNICAL SKILLS:")) {
            return "SKILLS";
        }
        if (normalized.matches("^(CERTIFICATION|COURSE|ACHIEVEMENT)S?$")) {
            return "CERTIFICATIONS";
        }
        if (normalized.matches("^(ACADEMIC )?PROJECTS?$")) {
            return "PROJECTS";
        }
        if (normalized.matches("^(WORK )?(EXPERIENCE|INTERNSHIP|EMPLOYMENT)S?$")) {
            return "EXPERIENCE";
        }
        return null;
    }

    private String extractEducation(String educationBlock) {
        String lower = educationBlock.toLowerCase();
        if (lower.contains("b.tech") || lower.contains("bachelor of technology") || lower.contains("b tech")) {
            return "B.Tech";
        }
        if (lower.contains("b.e") || lower.contains("bachelor of engineering")) {
            return "B.E";
        }
        if (lower.contains("m.tech")) {
            return "M.Tech";
        }
        if (lower.contains("mca")) {
            return "MCA";
        }
        if (lower.contains("bca")) {
            return "BCA";
        }
        if (lower.contains("b.sc")) {
            return "B.Sc";
        }
        return null;
    }

    private String extractSpecialization(String educationBlock) {
        String lower = educationBlock.toLowerCase();
        if (lower.contains("artificial intelligence and data science") || lower.contains("ai & ds") || lower.contains("ai and ds")) {
            return "Artificial Intelligence and Data Science";
        }
        if (lower.contains("computer science and engineering") || lower.contains("computer science")) {
            return "Computer Science and Engineering";
        }
        if (lower.contains("information technology")) {
            return "Information Technology";
        }
        if (lower.contains("electronics and communication")) {
            return "Electronics and Communication Engineering";
        }
        return null;
    }

    private String extractCollegeName(String educationBlock) {
        for (String line : educationBlock.split("\n")) {
            String trimmed = line.trim();
            String lower = trimmed.toLowerCase();
            if (lower.contains("college") || lower.contains("university") || lower.contains("institute of technology")) {
                return trimmed.replaceAll("^(College|Institution)\\s*:\\s*", "").trim();
            }
        }
        return null;
    }

    private Integer extractGraduationYear(String educationBlock, String rawText) {
        Matcher m = GRAD_YEAR_PATTERN.matcher(educationBlock);
        Integer best = null;
        while (m.find()) {
            int yr = Integer.parseInt(m.group(1));
            if (best == null || yr > best) {
                best = yr;
            }
        }
        if (best != null) {
            return best;
        }
        Matcher fallback = Pattern.compile("(?:graduation|batch|pass\\s*out|class of)\\s*[:-]?\\s*(20[1-3][0-9])", Pattern.CASE_INSENSITIVE).matcher(rawText);
        if (fallback.find()) {
            return Integer.parseInt(fallback.group(1));
        }
        return null;
    }

    private String extractSkills(String text) {
        List<String> found = new ArrayList<>();
        for (String skill : KNOWN_SKILLS) {
            String escaped = Pattern.quote(skill);
            Pattern p = Pattern.compile("(?i)(?:^|[^a-zA-Z0-9+#])" + escaped + "(?:$|[^a-zA-Z0-9+#])");
            if (p.matcher(text).find()) {
                if (!containsIgnoreCase(found, skill)) {
                    found.add(skill);
                }
            }
        }
        return String.join(", ", found);
    }

    private boolean containsIgnoreCase(List<String> list, String candidate) {
        return list.stream().anyMatch(item -> item.equalsIgnoreCase(candidate));
    }

    private String extractFirstMatch(Pattern pattern, String text, int group) {
        Matcher matcher = pattern.matcher(text);
        return matcher.find() ? matcher.group(group).trim() : null;
    }
}
