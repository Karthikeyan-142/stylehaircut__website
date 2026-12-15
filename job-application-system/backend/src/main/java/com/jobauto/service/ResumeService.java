package com.jobauto.service;

import com.jobauto.dto.ResumeDto;
import com.jobauto.entity.ResumeProfile;
import com.jobauto.exception.BadRequestException;
import com.jobauto.exception.ResourceNotFoundException;
import com.jobauto.repository.ResumeProfileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class ResumeService {

    private final ResumeProfileRepository resumeProfileRepository;
    private final ResumePdfParserService pdfParserService;
    private final Path resumeStorageDir;

    public ResumeService(ResumeProfileRepository resumeProfileRepository,
                         ResumePdfParserService pdfParserService,
                         @Value("${app.storage.resume-dir:data/resumes}") String resumeDir) {
        this.resumeProfileRepository = resumeProfileRepository;
        this.pdfParserService = pdfParserService;
        this.resumeStorageDir = Paths.get(resumeDir).toAbsolutePath().normalize();
    }

    @Transactional
    public ResumeDto.ResumeProfileResponse uploadAndAnalyze(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please select a PDF resume file to upload.");
        }
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || !originalFilename.toLowerCase().endsWith(".pdf")) {
            throw new BadRequestException("Only PDF format resumes are accepted.");
        }

        byte[] pdfBytes;
        try {
            pdfBytes = file.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("Could not read uploaded file: " + e.getMessage());
        }

        ResumePdfParserService.ParsedResumeData parsed = pdfParserService.parsePdfBytes(pdfBytes);

        Path storedFile = persistOriginalPdf(originalFilename, pdfBytes);

        ResumeProfile profile = resumeProfileRepository.findTopByOrderByUpdatedAtDesc()
                .orElseGet(ResumeProfile::new);

        profile.setFullName(parsed.fullName());
        profile.setEmail(parsed.email());
        profile.setMobileNumber(parsed.mobileNumber());
        profile.setCountryCode(parsed.countryCode() != null ? parsed.countryCode() : "+91");
        profile.setCurrentCity(parsed.currentCity());
        profile.setEducation(parsed.education());
        profile.setSpecialization(parsed.specialization());
        profile.setCollegeName(parsed.collegeName());
        profile.setGraduationYear(parsed.graduationYear());
        profile.setExperienceLabel(parsed.experienceLabel());
        profile.setExperienceYears(parsed.experienceYears());
        profile.setTechnicalSkills(parsed.technicalSkills());
        profile.setCertifications(parsed.certifications());
        profile.setProjects(parsed.projects());
        profile.setExperienceDetails(parsed.experienceDetails());
        profile.setOriginalFileName(sanitizeFilename(originalFilename));
        profile.setStoredFilePath(storedFile.toString());
        profile.setRawExtractedText(parsed.rawText());
        profile.setVerified(false);
        profile.setVerifiedAt(null);

        if (profile.getPreferredRoles() == null || profile.getPreferredRoles().isBlank()) {
            profile.setPreferredRoles("Java Developer, Junior Software Developer, Java Full Stack Developer, Java Backend Developer, Software Engineer - Entry Level, Associate Software Engineer, Graduate Engineer Trainee");
        }
        if (profile.getPreferredLocations() == null || profile.getPreferredLocations().isBlank()) {
            profile.setPreferredLocations("Chennai, Coimbatore, Bengaluru, Salem, India");
        }

        ResumeProfile saved = resumeProfileRepository.save(profile);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public ResumeDto.ResumeProfileResponse getCurrentProfile() {
        ResumeProfile profile = resumeProfileRepository.findTopByOrderByUpdatedAtDesc()
                .orElseThrow(() -> new ResourceNotFoundException("No resume has been uploaded yet. Please upload your PDF resume first."));
        return toResponse(profile);
    }

    @Transactional(readOnly = true)
    public ResumeProfile getCurrentVerifiedEntity() {
        ResumeProfile profile = resumeProfileRepository.findTopByOrderByUpdatedAtDesc()
                .orElseThrow(() -> new BadRequestException("No resume uploaded yet. Upload and verify your PDF resume before running automation."));
        if (!profile.isVerified()) {
            throw new BadRequestException("Your extracted resume profile has not been verified yet. Please review and confirm your details first.");
        }
        return profile;
    }

    @Transactional
    public ResumeDto.ResumeProfileResponse verifyAndUpdateProfile(ResumeDto.ResumeVerificationRequest req) {
        ResumeProfile profile = resumeProfileRepository.findTopByOrderByUpdatedAtDesc()
                .orElseGet(ResumeProfile::new);

        profile.setFullName(req.getFullName().trim());
        profile.setEmail(req.getEmail().trim());
        profile.setMobileNumber(req.getMobileNumber().trim());
        profile.setCountryCode(req.getCountryCode().trim());
        profile.setGender(req.getGender().trim());
        profile.setCurrentCity(req.getCurrentCity().trim());
        profile.setCurrentLocality(req.getCurrentLocality() != null ? req.getCurrentLocality().trim() : null);
        profile.setEducation(req.getEducation().trim());
        profile.setSpecialization(req.getSpecialization().trim());
        profile.setCollegeName(req.getCollegeName().trim());
        profile.setGraduationYear(req.getGraduationYear());
        profile.setExperienceLabel(req.getExperienceLabel().trim());
        profile.setExperienceYears(req.getExperienceYears());
        profile.setTechnicalSkills(req.getTechnicalSkills().trim());
        profile.setCertifications(req.getCertifications());
        profile.setProjects(req.getProjects());
        profile.setExperienceDetails(req.getExperienceDetails());

        if (req.getPreferredRoles() != null && !req.getPreferredRoles().isBlank()) {
            profile.setPreferredRoles(req.getPreferredRoles().trim());
        }
        if (req.getPreferredLocations() != null && !req.getPreferredLocations().isBlank()) {
            profile.setPreferredLocations(req.getPreferredLocations().trim());
        }

        profile.setVerified(true);
        profile.setVerifiedAt(Instant.now());

        ResumeProfile saved = resumeProfileRepository.save(profile);
        return toResponse(saved);
    }

    private Path persistOriginalPdf(String originalFilename, byte[] pdfBytes) {
        try {
            Files.createDirectories(resumeStorageDir);
            String safeName = UUID.randomUUID().toString().substring(0, 8) + "_" + sanitizeFilename(originalFilename);
            Path target = resumeStorageDir.resolve(safeName).normalize();
            if (!target.startsWith(resumeStorageDir)) {
                throw new BadRequestException("Invalid resume filename.");
            }
            Files.write(target, pdfBytes);
            return target;
        } catch (IOException e) {
            throw new BadRequestException("Unable to store uploaded resume PDF: " + e.getMessage());
        }
    }

    private String sanitizeFilename(String filename) {
        String base = Paths.get(filename).getFileName().toString();
        return base.replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    public ResumeDto.ResumeProfileResponse toResponse(ResumeProfile p) {
        ResumeDto.ResumeProfileResponse resp = new ResumeDto.ResumeProfileResponse();
        resp.setId(p.getId());
        resp.setFullName(p.getFullName());
        resp.setEmail(p.getEmail());
        resp.setMobileNumber(p.getMobileNumber());
        resp.setCountryCode(p.getCountryCode());
        resp.setGender(p.getGender());
        resp.setCurrentCity(p.getCurrentCity());
        resp.setCurrentLocality(p.getCurrentLocality());
        resp.setEducation(p.getEducation());
        resp.setSpecialization(p.getSpecialization());
        resp.setCollegeName(p.getCollegeName());
        resp.setGraduationYear(p.getGraduationYear());
        resp.setExperienceLabel(p.getExperienceLabel());
        resp.setExperienceYears(p.getExperienceYears());
        resp.setTechnicalSkills(p.getTechnicalSkills());
        resp.setSkillList(parseSkillList(p.getTechnicalSkills()));
        resp.setCertifications(p.getCertifications());
        resp.setProjects(p.getProjects());
        resp.setExperienceDetails(p.getExperienceDetails());
        resp.setPreferredRoles(p.getPreferredRoles());
        resp.setPreferredLocations(p.getPreferredLocations());
        resp.setOriginalFileName(p.getOriginalFileName());
        resp.setHasResumePdf(p.getStoredFilePath() != null && Files.exists(Paths.get(p.getStoredFilePath())));
        resp.setRawExtractedText(p.getRawExtractedText());
        resp.setVerified(p.isVerified());
        resp.setVerifiedAt(p.getVerifiedAt());
        resp.setUpdatedAt(p.getUpdatedAt());
        return resp;
    }

    private List<String> parseSkillList(String skills) {
        if (skills == null || skills.isBlank()) {
            return List.of();
        }
        return Arrays.stream(skills.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }
}
