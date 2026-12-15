package com.jobauto.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobauto.discovery.CompanyCareerAdapter;
import com.jobauto.discovery.DiscoveredJobCandidate;
import com.jobauto.discovery.JobPortalAdapter;
import com.jobauto.dto.JobDto;
import com.jobauto.entity.JobListing;
import com.jobauto.entity.ResumeProfile;
import com.jobauto.entity.SystemCounter;
import com.jobauto.enums.JobFilterStatus;
import com.jobauto.enums.JobPortal;
import com.jobauto.exception.BadRequestException;
import com.jobauto.exception.SecurityGateException;
import com.jobauto.repository.JobApplicationRepository;
import com.jobauto.repository.JobListingRepository;
import com.jobauto.repository.SystemCounterRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class JobDiscoveryService {

    public static final String COUNTER_DUPLICATES_PREVENTED = "DUPLICATE_JOBS_PREVENTED";

    private final List<JobPortalAdapter> adapters;
    private final CompanyCareerAdapter companyCareerAdapter;
    private final JobFilterService jobFilterService;
    private final ResumeMatchingService resumeMatchingService;
    private final ResumeService resumeService;
    private final JobListingRepository jobListingRepository;
    private final JobApplicationRepository jobApplicationRepository;
    private final SystemCounterRepository systemCounterRepository;
    private final ObjectMapper objectMapper;

    public JobDiscoveryService(
            List<JobPortalAdapter> adapters,
            CompanyCareerAdapter companyCareerAdapter,
            JobFilterService jobFilterService,
            ResumeMatchingService resumeMatchingService,
            ResumeService resumeService,
            JobListingRepository jobListingRepository,
            JobApplicationRepository jobApplicationRepository,
            SystemCounterRepository systemCounterRepository,
            ObjectMapper objectMapper) {
        this.adapters = adapters;
        this.companyCareerAdapter = companyCareerAdapter;
        this.jobFilterService = jobFilterService;
        this.resumeMatchingService = resumeMatchingService;
        this.resumeService = resumeService;
        this.jobListingRepository = jobListingRepository;
        this.jobApplicationRepository = jobApplicationRepository;
        this.systemCounterRepository = systemCounterRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public JobDto.DiscoveryRunResponse runDiscovery(JobDto.JobDiscoveryRequest request) {
        ResumeProfile profile = resumeService.getCurrentVerifiedEntity();

        List<String> roles = (request != null && request.getRoles() != null && !request.getRoles().isEmpty())
                ? request.getRoles()
                : splitCsv(profile.getPreferredRoles(), List.of(
                        "Java Developer - Fresher", "Junior Software Developer",
                        "Java Full Stack Developer", "Java Backend Developer",
                        "Software Engineer - Entry Level", "Associate Software Engineer",
                        "Graduate Engineer Trainee"));

        List<String> locations = (request != null && request.getLocations() != null && !request.getLocations().isEmpty())
                ? request.getLocations()
                : splitCsv(profile.getPreferredLocations(), List.of("Chennai", "Coimbatore", "Bengaluru", "Salem", "India"));

        Set<JobPortal> requestedPortals = (request != null && request.getPortals() != null && !request.getPortals().isEmpty())
                ? new HashSet<>(request.getPortals())
                : null;

        List<DiscoveredJobCandidate> candidates = new ArrayList<>();
        List<String> warnings = new ArrayList<>();

        for (JobPortalAdapter adapter : adapters) {
            if (!adapter.isEnabled()) {
                continue;
            }
            if (requestedPortals != null && !requestedPortals.contains(adapter.getPortal())
                    && adapter.getPortal() != JobPortal.LOCAL_SANDBOX) {
                continue;
            }
            try {
                candidates.addAll(adapter.discoverJobs(roles, locations));
            } catch (SecurityGateException gateEx) {
                warnings.add(gateEx.getMessage());
            } catch (Exception ex) {
                warnings.add("Adapter " + adapter.getPortal() + " warning: " + ex.getMessage());
            }
        }

        return ingestCandidates(candidates, profile, warnings);
    }

    @Transactional
    public JobDto.JobListingResponse importJobFromUrl(JobDto.ImportJobUrlRequest request) {
        ResumeProfile profile = resumeService.getCurrentVerifiedEntity();
        DiscoveredJobCandidate candidate;
        if (request.getJobTitle() != null && !request.getJobTitle().isBlank()
                && request.getCompanyName() != null && !request.getCompanyName().isBlank()) {
            candidate = new DiscoveredJobCandidate(
                    request.getPortal() != null ? request.getPortal() : JobPortal.COMPANY_CAREER,
                    null,
                    request.getCompanyName().trim(),
                    request.getJobTitle().trim(),
                    request.getJobLocation() != null && !request.getJobLocation().isBlank() ? request.getJobLocation().trim() : "India",
                    request.getJobUrl().trim(),
                    request.getDescription() != null ? request.getDescription().trim() : request.getJobTitle(),
                    null, null, null, null, null, false
            );
        } else {
            try {
                candidate = companyCareerAdapter.parseDirectUrl(request.getJobUrl().trim(), request.getPortal());
            } catch (Exception e) {
                throw new BadRequestException("Could not fetch job details from URL: " + e.getMessage());
            }
        }

        String dedupKey = jobFilterService.buildDedupKey(candidate.companyName(), candidate.jobTitle());
        if (jobListingRepository.existsByDedupKey(dedupKey) || jobListingRepository.existsByJobUrl(candidate.jobUrl())) {
            incrementDuplicateCounter(1);
            throw new BadRequestException("Duplicate job detected: A listing for '" + candidate.jobTitle() + "' at '" + candidate.companyName() + "' already exists.");
        }

        JobListing saved = saveEvaluatedJob(candidate, dedupKey, profile);
        return toResponse(saved);
    }

    @Transactional
    public JobDto.DiscoveryRunResponse ingestCandidates(List<DiscoveredJobCandidate> candidates,
                                                       ResumeProfile profile,
                                                       List<String> warnings) {
        int newlySaved = 0;
        int eligibleCount = 0;
        int rejectedCount = 0;
        int duplicatesPrevented = 0;
        Set<String> batchKeys = new HashSet<>();

        for (DiscoveredJobCandidate candidate : candidates) {
            String dedupKey = jobFilterService.buildDedupKey(candidate.companyName(), candidate.jobTitle());
            if (batchKeys.contains(dedupKey)
                    || jobListingRepository.existsByDedupKey(dedupKey)
                    || jobListingRepository.existsByJobUrl(candidate.jobUrl())) {
                duplicatesPrevented++;
                continue;
            }
            batchKeys.add(dedupKey);
            JobListing saved = saveEvaluatedJob(candidate, dedupKey, profile);
            newlySaved++;
            if (saved.isEligible()) {
                eligibleCount++;
            } else {
                rejectedCount++;
            }
        }

        if (duplicatesPrevented > 0) {
            incrementDuplicateCounter(duplicatesPrevented);
        }

        return new JobDto.DiscoveryRunResponse(
                candidates.size(),
                newlySaved,
                eligibleCount,
                rejectedCount,
                duplicatesPrevented,
                warnings
        );
    }

    private JobListing saveEvaluatedJob(DiscoveredJobCandidate candidate, String dedupKey, ResumeProfile profile) {
        JobFilterService.FilterDecision decision = jobFilterService.evaluate(candidate, profile);

        JobListing job = new JobListing();
        job.setPortal(candidate.portal());
        job.setExternalJobId(candidate.externalJobId());
        job.setDedupKey(dedupKey);
        job.setCompanyName(candidate.companyName());
        job.setJobTitle(candidate.jobTitle());
        job.setJobLocation(candidate.jobLocation());
        job.setJobUrl(candidate.jobUrl());
        job.setDescription(candidate.description());
        job.setRequiredSkills(candidate.requiredSkills());
        job.setMinExperienceYears(decision.parsedMinExp());
        job.setMaxExperienceYears(decision.parsedMaxExp());
        job.setEducationRequirement(candidate.educationRequirement());
        job.setGraduationYearRequirement(candidate.graduationYearRequirement());
        job.setRequiresPayment(decision.requiresPayment());
        job.setSuspicious(decision.suspicious());
        job.setEligible(decision.eligible());
        job.setFilterStatus(decision.status());
        job.setRejectionReason(decision.rejectionReason());

        resumeMatchingService.evaluateAndApplyMatch(job, profile);
        return jobListingRepository.save(job);
    }

    @Transactional
    public int rematchEligibleJobs() {
        ResumeProfile profile = resumeService.getCurrentVerifiedEntity();
        List<JobListing> allJobs = jobListingRepository.findAll();
        int updated = 0;
        for (JobListing job : allJobs) {
            if (job.isEligible()) {
                resumeMatchingService.evaluateAndApplyMatch(job, profile);
                jobListingRepository.save(job);
                updated++;
            }
        }
        return updated;
    }

    @Transactional(readOnly = true)
    public List<JobDto.JobListingResponse> listJobs(JobFilterStatus filterStatus) {
        List<JobListing> jobs = filterStatus == null
                ? jobListingRepository.findAllByOrderByMatchPercentageDescDiscoveredAtDesc()
                : jobListingRepository.findByFilterStatusOrderByMatchPercentageDescDiscoveredAtDesc(filterStatus);
        return jobs.stream().map(this::toResponse).toList();
    }

    public long getDuplicatesPreventedCount() {
        return systemCounterRepository.findById(COUNTER_DUPLICATES_PREVENTED)
                .map(SystemCounter::getCounterValue)
                .orElse(0L);
    }

    private void incrementDuplicateCounter(int delta) {
        SystemCounter counter = systemCounterRepository.findById(COUNTER_DUPLICATES_PREVENTED)
                .orElseGet(() -> new SystemCounter(COUNTER_DUPLICATES_PREVENTED, 0L));
        counter.setCounterValue(counter.getCounterValue() + delta);
        systemCounterRepository.save(counter);
    }

    private List<String> splitCsv(String csv, List<String> defaults) {
        if (csv == null || csv.isBlank()) {
            return defaults;
        }
        List<String> items = Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        return items.isEmpty() ? defaults : items;
    }

    public JobDto.JobListingResponse toResponse(JobListing j) {
        JobDto.JobListingResponse resp = new JobDto.JobListingResponse();
        resp.setId(j.getId());
        resp.setPortal(j.getPortal());
        resp.setPortalDisplayName(j.getPortal().getDisplayName());
        resp.setCompanyName(j.getCompanyName());
        resp.setJobTitle(j.getJobTitle());
        resp.setJobLocation(j.getJobLocation());
        resp.setJobUrl(j.getJobUrl());
        resp.setDescription(j.getDescription());
        resp.setRequiredSkills(j.getRequiredSkills());
        resp.setMinExperienceYears(j.getMinExperienceYears());
        resp.setMaxExperienceYears(j.getMaxExperienceYears());
        resp.setEducationRequirement(j.getEducationRequirement());
        resp.setGraduationYearRequirement(j.getGraduationYearRequirement());
        resp.setRequiresPayment(j.isRequiresPayment());
        resp.setSuspicious(j.isSuspicious());
        resp.setEligible(j.isEligible());
        resp.setFilterStatus(j.getFilterStatus());
        resp.setRejectionReason(j.getRejectionReason());
        resp.setMatchPercentage(j.getMatchPercentage());
        resp.setMatchedSkills(splitCsv(j.getMatchedSkills(), List.of()));
        resp.setMissingSkills(splitCsv(j.getMissingSkills(), List.of()));
        resp.setMatchBreakdown(parseBreakdown(j.getMatchBreakdownJson()));
        resp.setApplicationExists(jobApplicationRepository.existsByJobListingId(j.getId()));
        resp.setDiscoveredAt(j.getDiscoveredAt());
        return resp;
    }

    private Map<String, Object> parseBreakdown(String json) {
        if (json == null || json.isBlank()) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }
}
