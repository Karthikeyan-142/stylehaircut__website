package com.stylecut.repository;

import com.stylecut.entity.WebhookEventRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface WebhookEventRepository extends JpaRepository<WebhookEventRecord, Long> {
    Optional<WebhookEventRecord> findByEventId(String eventId);
    boolean existsByEventId(String eventId);
}
