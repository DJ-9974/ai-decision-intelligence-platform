package com.dheeraj.ai.auth.repository;

import com.dheeraj.ai.auth.entity.Dataset;
import com.dheeraj.ai.auth.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DatasetRepository extends JpaRepository<Dataset, Long> {
    List<Dataset> findByUserOrderByCreatedAtDesc(User user);
    Page<Dataset> findByUser(User user, Pageable pageable);
    Optional<Dataset> findByIdAndUser(Long id, User user);
    long countByUser(User user);
    void deleteByUser(User user);
}
