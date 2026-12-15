package com.jobauto.service;

import com.jobauto.dto.AutomationDto;
import com.jobauto.entity.AutomationRunLog;
import com.jobauto.entity.NotificationEvent;
import com.jobauto.entity.ResumeProfile;
import com.jobauto.enums.ApplicationStatus;
import com.jobauto.enums.JobFilterStatus;
import com.jobauto.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class DashboardService {

    private final JobListingRepository jobListingRepository;
    private final JobApplicationRepository jobApplicationRepository;
    private final NotificationEventRepository notificationEventRepository;
    private final AutomationRunLogRepository runLogRepository;
    private final ResumeProfileRepository resumeProfileRepository;
    private final JobDiscoveryService jobDiscoveryService;

    public DashboardService(
            JobListingRepository jobListingRepository,
            JobApplicationRepository jobApplicationRepository,
            NotificationEventRepository notificationEventRepository,
            AutomationRunLogRepository runLogRepository,
            ResumeProfileRepository resumeProfileRepository,
            JobDiscoveryService jobDiscoveryService) {
        this.jobListingRepository = jobListingRepository;
        this.jobApplicationRepository = jobApplicationRepository;
        this.notificationEventRepository = notificationEventRepository;
        this.runLogRepository = runLogRepository;
        this.resumeProfileRepository = resumeProfileRepository;
        this.jobDiscoveryService = jobDiscoveryService;
    }

    @Transactional(readOnly = true)
    public AutomationDto.DashboardSummaryResponse getSummary() {
        AutomationDto.DashboardSummaryResponse resp = new AutomationDto.DashboardSummaryResponse();
        long totalDiscovered = jobListingRepository.count();
        long eligible = jobListingRepository.countByEligibleTrue();
        long filteredOut = jobListingRepository.countByFilterStatus(JobFilterStatus.REJECTED);

        long prepared = jobApplicationRepository.countByStatusIn(List.of(
                ApplicationStatus.PREPARED,
                ApplicationStatus.AWAITING_APPROVAL
        ));
        long submitted = jobApplicationRepository.countByStatus(ApplicationStatus.SUBMITTED);
        long pending = jobApplicationRepository.countByStatusIn(List.of(
                ApplicationStatus.PENDING,
                ApplicationStatus.IN_PROGRESS,
                ApplicationStatus.AWAITING_APPROVAL,
                ApplicationStatus.AWAITING_USER_LOGIN,
                ApplicationStatus.PAUSED_SECURITY_GATE,
                ApplicationStatus.SUBMISSION_UNCONFIRMED
        ));
        long rejectedApps = jobApplicationRepository.countByStatus(ApplicationStatus.REJECTED);

        resp.setTotalJobsDiscovered(totalDiscovered);
        resp.setEligibleJobs(eligible);
        resp.setJobsMatched(eligible);
        resp.setApplicationsPrepared(prepared);
        resp.setApplicationsSubmitted(submitted);
        resp.setApplicationsPending(pending);
        resp.setRejectedApplications(rejectedApps);
        resp.setFilteredOutJobs(filteredOut);
        resp.setDuplicateJobsPrevented(jobDiscoveryService.getDuplicatesPreventedCount());
        resp.setUnreadNotifications(notificationEventRepository.countByReadFlagFalse());

        Optional<ResumeProfile> profileOpt = resumeProfileRepository.findTopByOrderByUpdatedAtDesc();
        resp.setResumeUploaded(profileOpt.isPresent());
        resp.setResumeVerified(profileOpt.map(ResumeProfile::isVerified).orElse(false));
        resp.setResumeOwnerName(profileOpt.map(ResumeProfile::getFullName).orElse(null));
        resp.setResumeFileName(profileOpt.map(ResumeProfile::getOriginalFileName).orElse(null));

        resp.setNotifications(notificationEventRepository.findTop30ByOrderByCreatedAtDesc()
                .stream().map(this::toNotifItem).toList());
        resp.setRecentRuns(runLogRepository.findTop20ByOrderByStartedAtDesc()
                .stream().map(this::toRunItem).toList());
        return resp;
    }

    @Transactional
    public void markAllNotificationsRead() {
        List<NotificationEvent> all = notificationEventRepository.findAll();
        for (NotificationEvent n : all) {
            if (!n.isReadFlag()) {
                n.setReadFlag(true);
            }
        }
        notificationEventRepository.saveAll(all);
    }

    private AutomationDto.NotificationItem toNotifItem(NotificationEvent e) {
        AutomationDto.NotificationItem item = new AutomationDto.NotificationItem();
        item.setId(e.getId());
        item.setType(e.getType().name());
        item.setTitle(e.getTitle());
        item.setMessage(e.getMessage());
        item.setApplicationId(e.getApplicationId());
        item.setRead(e.isReadFlag());
        item.setCreatedAt(e.getCreatedAt());
        return item;
    }

    private AutomationDto.RunLogItem toRunItem(AutomationRunLog r) {
        AutomationDto.RunLogItem item = new AutomationDto.RunLogItem();
        item.setId(r.getId());
        item.setTriggerType(r.getTriggerType());
        item.setStatus(r.getStatus());
        item.setJobsDiscovered(r.getJobsDiscovered());
        item.setEligibleJobs(r.getEligibleJobs());
        item.setDuplicatesPrevented(r.getDuplicatesPrevented());
        item.setJobsMatched(r.getJobsMatched());
        item.setApplicationsPrepared(r.getApplicationsPrepared());
        item.setNotificationsCreated(r.getNotificationsCreated());
        item.setSummaryMessage(r.getSummaryMessage());
        item.setStartedAt(r.getStartedAt());
        item.setFinishedAt(r.getFinishedAt());
        return item;
    }
}
