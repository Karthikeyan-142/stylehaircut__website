package com.stylecut.repository;

import com.stylecut.entity.RefundRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RefundRepository extends JpaRepository<RefundRecord, Long> {
    Optional<RefundRecord> findByGatewayRefundId(String gatewayRefundId);

    @Query("SELECT COALESCE(SUM(r.amountMinor), 0) FROM RefundRecord r WHERE r.status = 'PROCESSED'")
    long calculateTotalRefundsMinor();
}
