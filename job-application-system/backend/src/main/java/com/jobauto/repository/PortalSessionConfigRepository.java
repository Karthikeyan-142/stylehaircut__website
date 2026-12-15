package com.jobauto.repository;

import com.jobauto.entity.PortalSessionConfig;
import com.jobauto.enums.JobPortal;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PortalSessionConfigRepository extends JpaRepository<PortalSessionConfig, Long> {
    Optional<PortalSessionConfig> findByPortal(JobPortal portal);
}
