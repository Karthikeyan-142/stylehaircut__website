package com.jobauto.service;

import com.jobauto.dto.AutomationDto;
import com.jobauto.entity.PortalSessionConfig;
import com.jobauto.enums.JobPortal;
import com.jobauto.repository.PortalSessionConfigRepository;
import com.jobauto.security.EncryptionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class PortalConfigService {

    private static final List<JobPortal> MANAGED_PORTALS = List.of(
            JobPortal.NAUKRI,
            JobPortal.LINKEDIN,
            JobPortal.INDEED,
            JobPortal.FOUNDIT,
            JobPortal.COMPANY_CAREER,
            JobPortal.LOCAL_SANDBOX
    );

    private final PortalSessionConfigRepository repository;
    private final EncryptionService encryptionService;

    public PortalConfigService(PortalSessionConfigRepository repository, EncryptionService encryptionService) {
        this.repository = repository;
        this.encryptionService = encryptionService;
    }

    @Transactional
    public List<AutomationDto.PortalConfigDto> listAllPortals() {
        List<AutomationDto.PortalConfigDto> list = new ArrayList<>();
        for (JobPortal portal : MANAGED_PORTALS) {
            PortalSessionConfig cfg = repository.findByPortal(portal).orElseGet(() -> {
                PortalSessionConfig created = new PortalSessionConfig();
                created.setPortal(portal);
                created.setEnabled(true);
                created.setUseAuthenticatedBrowserSession(true);
                created.setChromeProfileName("Default");
                return repository.save(created);
            });
            list.add(toDto(cfg));
        }
        return list;
    }

    @Transactional
    public AutomationDto.PortalConfigDto updatePortal(JobPortal portal, AutomationDto.PortalConfigDto req) {
        PortalSessionConfig cfg = repository.findByPortal(portal).orElseGet(() -> {
            PortalSessionConfig c = new PortalSessionConfig();
            c.setPortal(portal);
            return c;
        });
        cfg.setEnabled(req.isEnabled());
        cfg.setUseAuthenticatedBrowserSession(req.isUseAuthenticatedBrowserSession());
        cfg.setChromeUserDataDir(req.getChromeUserDataDir() != null ? req.getChromeUserDataDir().trim() : null);
        cfg.setChromeProfileName(req.getChromeProfileName() != null && !req.getChromeProfileName().isBlank()
                ? req.getChromeProfileName().trim() : "Default");

        if (req.getUsernameInput() != null && !req.getUsernameInput().isBlank()) {
            cfg.setEncryptedUsername(encryptionService.encrypt(req.getUsernameInput().trim()));
        }
        if (req.getNotesInput() != null && !req.getNotesInput().isBlank()) {
            cfg.setEncryptedNotes(encryptionService.encrypt(req.getNotesInput().trim()));
        }
        return toDto(repository.save(cfg));
    }

    private AutomationDto.PortalConfigDto toDto(PortalSessionConfig cfg) {
        AutomationDto.PortalConfigDto dto = new AutomationDto.PortalConfigDto();
        dto.setPortal(cfg.getPortal());
        dto.setDisplayName(cfg.getPortal().getDisplayName());
        dto.setEnabled(cfg.isEnabled());
        dto.setUseAuthenticatedBrowserSession(cfg.isUseAuthenticatedBrowserSession());
        dto.setChromeUserDataDir(cfg.getChromeUserDataDir());
        dto.setChromeProfileName(cfg.getChromeProfileName());
        if (cfg.getEncryptedUsername() != null && !cfg.getEncryptedUsername().isBlank()) {
            String plain = encryptionService.decrypt(cfg.getEncryptedUsername());
            dto.setMaskedUsername(plain.contains("@")
                    ? encryptionService.maskEmail(plain)
                    : encryptionService.maskPhone(plain));
        }
        dto.setUpdatedAt(cfg.getUpdatedAt());
        return dto;
    }
}
