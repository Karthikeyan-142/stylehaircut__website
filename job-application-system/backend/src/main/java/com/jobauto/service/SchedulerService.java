package com.jobauto.service;

import com.jobauto.dto.AutomationDto;
import com.jobauto.dto.JobDto;
import com.jobauto.entity.AutomationRunLog;
import com.jobauto.entity.AutomationScheduleConfig;
import com.jobauto.entity.JobListing;
import com.jobauto.entity.NotificationEvent;
import com.jobauto.enums.JobFilterStatus;
import com.jobauto.enums.NotificationType;
import com.jobauto.repository.AutomationRunLogRepository;
import com.jobauto.repository.AutomationScheduleConfigRepository;
import com.jobauto.repository.JobApplicationRepository;
import com.jobauto.repository.JobListingRepository;
import com.jobauto.repository.NotificationEventRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.TaskScheduler;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.scheduling.support.CronTrigger;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.ScheduledFuture;

@Service
public class SchedulerService {

    private static final Logger log = LoggerFactory.getLogger(SchedulerService.class);

    private final AutomationScheduleConfigRepository scheduleRepository;
    private final AutomationRunLogRepository runLogRepository;
    private final JobListingRepository jobListingRepository;
    private final JobApplicationRepository jobApplicationRepository;
    private final NotificationEventRepository notificationRepository;
    private final JobDiscoveryService jobDiscoveryService;
    private final ApplicationAutomationService applicationAutomationService;
    private final JobFilterService jobFilterService;
    private final String timezone;

    private final TaskScheduler taskScheduler;
    private ScheduledFuture<?> scheduledTask;

    public SchedulerService(
            AutomationScheduleConfigRepository scheduleRepository,
            AutomationRunLogRepository runLogRepository,
            JobListingRepository jobListingRepository,
            JobApplicationRepository jobApplicationRepository,
            NotificationEventRepository notificationRepository,
            JobDiscoveryService jobDiscoveryService,
            ApplicationAutomationService applicationAutomationService,
            JobFilterService jobFilterService,
            @Value("${app.timezone:Asia/Kolkata}") String timezone) {
        this.scheduleRepository = scheduleRepository;
        this.runLogRepository = runLogRepository;
        this.jobListingRepository = jobListingRepository;
        this.jobApplicationRepository = jobApplicationRepository;
        this.notificationRepository = notificationRepository;
        this.jobDiscoveryService = jobDiscoveryService;
        this.applicationAutomationService = applicationAutomationService;
        this.jobFilterService = jobFilterService;
        this.timezone = timezone;

        ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(2);
        scheduler.setThreadNamePrefix("job-auto-sched-");
        scheduler.initialize();
        this.taskScheduler = scheduler;
    }

    @PostConstruct
    public void initSchedule() {
        AutomationScheduleConfig config = getOrCreateConfig();
        refreshDynamicTrigger(config);
    }

    @Transactional
    public AutomationScheduleConfig getOrCreateConfig() {
        return scheduleRepository.findAll().stream().findFirst().orElseGet(() -> {
            AutomationScheduleConfig cfg = new AutomationScheduleConfig();
            cfg.setEnabled(false);
            cfg.setDailyRunTime("09:00");
            cfg.setCronExpression("0 0 9 * * *");
            cfg.setAutoJobDiscovery(true);
            cfg.setAutoResumeMatching(true);
            cfg.setAutoFormPreparation(true);
            cfg.setApprovalNotificationsEnabled(true);
            cfg.setMaxApplicationsPerRun(10);
            cfg.setMinMatchThreshold(55.0);
            return scheduleRepository.save(cfg);
        });
    }

    @Transactional
    public AutomationDto.ScheduleConfigDto getScheduleDto() {
        return toDto(getOrCreateConfig());
    }

    @Transactional
    public AutomationDto.ScheduleConfigDto updateSchedule(AutomationDto.ScheduleConfigDto req) {
        AutomationScheduleConfig cfg = getOrCreateConfig();
        cfg.setEnabled(req.isEnabled());
        cfg.setDailyRunTime(req.getDailyRunTime());
        String[] hm = req.getDailyRunTime().split(":");
        int hour = Integer.parseInt(hm[0]);
        int min = Integer.parseInt(hm[1]);
        cfg.setCronExpression(String.format("0 %d %d * * *", min, hour));
        cfg.setAutoJobDiscovery(req.isAutoJobDiscovery());
        cfg.setAutoResumeMatching(req.isAutoResumeMatching());
        cfg.setAutoFormPreparation(req.isAutoFormPreparation());
        cfg.setApprovalNotificationsEnabled(req.isApprovalNotificationsEnabled());
        cfg.setMaxApplicationsPerRun(req.getMaxApplicationsPerRun());
        cfg.setMinMatchThreshold(req.getMinMatchThreshold());

        AutomationScheduleConfig saved = scheduleRepository.save(cfg);
        refreshDynamicTrigger(saved);
        return toDto(saved);
    }

    private synchronized void refreshDynamicTrigger(AutomationScheduleConfig cfg) {
        if (scheduledTask != null) {
            scheduledTask.cancel(false);
            scheduledTask = null;
        }
        if (cfg.isEnabled()) {
            CronTrigger trigger = new CronTrigger(cfg.getCronExpression(), ZoneId.of(timezone));
            scheduledTask = taskScheduler.schedule(() -> {
                try {
                    runPipeline("SCHEDULED", false);
                } catch (Exception e) {
                    log.error("Scheduled automation run failed: {}", e.getMessage());
                }
            }, trigger);
            log.info("Scheduled daily job automation at {} ({}) [{}]", cfg.getDailyRunTime(), cfg.getCronExpression(), timezone);
        }
    }

    @Transactional
    public AutomationDto.RunLogItem runPipeline(String triggerType, boolean headless) {
        AutomationScheduleConfig cfg = getOrCreateConfig();
        AutomationRunLog runLog = new AutomationRunLog();
        runLog.setTriggerType(triggerType);
        runLog.setStatus("RUNNING");
        runLog.setStartedAt(Instant.now());
        runLog = runLogRepository.save(runLog);

        int discovered = 0;
        int eligible = 0;
        int duplicates = 0;
        int matched = 0;
        int prepared = 0;
        int notifications = 0;

        try {
            if (cfg.isAutoJobDiscovery()) {
                JobDto.DiscoveryRunResponse discovery = jobDiscoveryService.runDiscovery(null);
                discovered = discovery.getNewlySaved();
                eligible = discovery.getEligibleCount();
                duplicates = discovery.getDuplicatesPrevented();
            }

            if (cfg.isAutoResumeMatching()) {
                matched = jobDiscoveryService.rematchEligibleJobs();
            }

            if (cfg.isAutoFormPreparation()) {
                List<JobListing> candidates = jobListingRepository
                        .findByFilterStatusOrderByMatchPercentageDescDiscoveredAtDesc(JobFilterStatus.ELIGIBLE);
                for (JobListing job : candidates) {
                    if (prepared >= cfg.getMaxApplicationsPerRun()) {
                        break;
                    }
                    if (job.getMatchPercentage() < cfg.getMinMatchThreshold()) {
                        continue;
                    }
                    String dedupSig = jobFilterService.buildDedupKey(job.getCompanyName(), job.getJobTitle());
                    if (jobApplicationRepository.existsByJobListingId(job.getId())
                            || jobApplicationRepository.existsByDedupSignature(dedupSig)) {
                        continue;
                    }
                    applicationAutomationService.prepareApplication(job.getId(), headless);
                    prepared++;
                }
            }

            if (cfg.isApprovalNotificationsEnabled() && prepared > 0) {
                NotificationEvent summaryNotif = new NotificationEvent();
                summaryNotif.setType(NotificationType.RUN_SUMMARY);
                summaryNotif.setTitle(prepared + " Application(s) Ready for Approval");
                summaryNotif.setMessage("Automation run (" + triggerType + ") discovered " + discovered
                        + " new jobs, matched " + matched + ", and prepared " + prepared
                        + " application(s) waiting for your approval.");
                notificationRepository.save(summaryNotif);
                notifications++;
            }

            cfg.setLastRunAt(Instant.now());
            scheduleRepository.save(cfg);

            runLog.setStatus("COMPLETED");
            runLog.setJobsDiscovered(discovered);
            runLog.setEligibleJobs(eligible);
            runLog.setDuplicatesPrevented(duplicates);
            runLog.setJobsMatched(matched);
            runLog.setApplicationsPrepared(prepared);
            runLog.setNotificationsCreated(notifications);
            runLog.setSummaryMessage("Discovered " + discovered + " jobs (" + eligible + " eligible, "
                    + duplicates + " duplicates skipped), matched " + matched + ", prepared " + prepared + " applications.");
            runLog.setFinishedAt(Instant.now());
        } catch (Exception e) {
            runLog.setStatus("FAILED");
            runLog.setSummaryMessage("Pipeline stopped: " + e.getMessage());
            runLog.setFinishedAt(Instant.now());
        }

        AutomationRunLog savedLog = runLogRepository.save(runLog);
        return toRunItem(savedLog);
    }

    private AutomationDto.ScheduleConfigDto toDto(AutomationScheduleConfig cfg) {
        AutomationDto.ScheduleConfigDto dto = new AutomationDto.ScheduleConfigDto();
        dto.setEnabled(cfg.isEnabled());
        dto.setDailyRunTime(cfg.getDailyRunTime());
        dto.setCronExpression(cfg.getCronExpression());
        dto.setAutoJobDiscovery(cfg.isAutoJobDiscovery());
        dto.setAutoResumeMatching(cfg.isAutoResumeMatching());
        dto.setAutoFormPreparation(cfg.isAutoFormPreparation());
        dto.setApprovalNotificationsEnabled(cfg.isApprovalNotificationsEnabled());
        dto.setMaxApplicationsPerRun(cfg.getMaxApplicationsPerRun());
        dto.setMinMatchThreshold(cfg.getMinMatchThreshold());
        dto.setLastRunAt(cfg.getLastRunAt());
        return dto;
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
