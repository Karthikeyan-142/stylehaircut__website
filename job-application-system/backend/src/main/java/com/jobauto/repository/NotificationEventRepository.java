package com.jobauto.repository;

import com.jobauto.entity.NotificationEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationEventRepository extends JpaRepository<NotificationEvent, Long> {
    List<NotificationEvent> findTop30ByOrderByCreatedAtDesc();
    long countByReadFlagFalse();
}
