package com.stylecut.repository;

import com.stylecut.entity.BarberSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface BarberScheduleRepository extends JpaRepository<BarberSchedule, Long> {
    List<BarberSchedule> findByBarberId(Long barberId);
    Optional<BarberSchedule> findByBarberIdAndDayOfWeek(Long barberId, Integer dayOfWeek);
}
