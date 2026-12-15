package com.jobauto.repository;

import com.jobauto.entity.JobListing;
import com.jobauto.enums.JobFilterStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobListingRepository extends JpaRepository<JobListing, Long> {
    Optional<JobListing> findByDedupKey(String dedupKey);
    boolean existsByDedupKey(String dedupKey);
    boolean existsByJobUrl(String jobUrl);
    List<JobListing> findByFilterStatusOrderByMatchPercentageDescDiscoveredAtDesc(JobFilterStatus status);
    List<JobListing> findAllByOrderByMatchPercentageDescDiscoveredAtDesc();
    long countByFilterStatus(JobFilterStatus status);
    long countByEligibleTrue();
}
