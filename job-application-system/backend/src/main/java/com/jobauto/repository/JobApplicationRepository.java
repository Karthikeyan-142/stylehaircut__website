package com.jobauto.repository;

import com.jobauto.entity.JobApplication;
import com.jobauto.enums.ApplicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {
    Optional<JobApplication> findByJobListingId(Long jobListingId);
    boolean existsByJobListingId(Long jobListingId);
    boolean existsByDedupSignature(String dedupSignature);
    List<JobApplication> findAllByOrderByUpdatedAtDesc();
    List<JobApplication> findByStatusOrderByUpdatedAtDesc(ApplicationStatus status);
    long countByStatus(ApplicationStatus status);
    long countByStatusIn(Collection<ApplicationStatus> statuses);
}
