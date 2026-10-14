package com.stylecut.repository;

import com.stylecut.entity.Hairstyle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface HairstyleRepository extends JpaRepository<Hairstyle, Long> {
    List<Hairstyle> findByActiveTrue();
    List<Hairstyle> findByCategoryAndActiveTrue(String category);
}
