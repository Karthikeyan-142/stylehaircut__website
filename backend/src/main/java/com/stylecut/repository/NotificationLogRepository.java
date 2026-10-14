package com.stylecut.repository;

import com.stylecut.entity.NotificationLog;
import com.stylecut.enums.NotificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationLogRepository extends JpaRepository<NotificationLog, Long> {
    List<NotificationLog> findByBookingId(Long bookingId);
    List<NotificationLog> findByDeliveryStatus(NotificationStatus status);
    long countByDeliveryStatus(NotificationStatus status);
}
