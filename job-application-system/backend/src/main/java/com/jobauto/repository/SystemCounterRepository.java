package com.jobauto.repository;

import com.jobauto.entity.SystemCounter;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SystemCounterRepository extends JpaRepository<SystemCounter, String> {
}
