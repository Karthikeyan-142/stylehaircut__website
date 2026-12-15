package com.jobauto.controller;

import com.jobauto.dto.AutomationDto;
import com.jobauto.enums.JobPortal;
import com.jobauto.service.PortalConfigService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/portals")
public class PortalConfigController {

    private final PortalConfigService portalConfigService;

    public PortalConfigController(PortalConfigService portalConfigService) {
        this.portalConfigService = portalConfigService;
    }

    @GetMapping
    public ResponseEntity<List<AutomationDto.PortalConfigDto>> listPortals() {
        return ResponseEntity.ok(portalConfigService.listAllPortals());
    }

    @PutMapping("/{portal}")
    public ResponseEntity<AutomationDto.PortalConfigDto> updatePortal(
            @PathVariable JobPortal portal,
            @RequestBody AutomationDto.PortalConfigDto request) {
        return ResponseEntity.ok(portalConfigService.updatePortal(portal, request));
    }
}
