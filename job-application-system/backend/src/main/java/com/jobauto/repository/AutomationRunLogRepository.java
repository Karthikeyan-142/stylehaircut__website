package com.jobauto.repository;

import com.jobauto.entity.AutomationRunLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AutomationRunLogRepository extends JpaRepository<AutomationRunLog, Long> {
    List<AutomationRunLog> findTop20ByOrderByStartedAtDesc();
}
