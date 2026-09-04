package com.dheeraj.ai.auth.repository;

import com.dheeraj.ai.auth.entity.AnalysisResult;
import com.dheeraj.ai.auth.entity.Dataset;
import com.dheeraj.ai.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnalysisResultRepository extends JpaRepository<AnalysisResult, Long> {
    List<AnalysisResult> findByDatasetOrderByCreatedAtDesc(Dataset dataset);
    List<AnalysisResult> findByUserOrderByCreatedAtDesc(User user);
    Optional<AnalysisResult> findTopByDatasetOrderByCreatedAtDesc(Dataset dataset);
    Optional<AnalysisResult> findByIdAndUser(Long id, User user);
    long countByUser(User user);
    void deleteByDataset(Dataset dataset);
}
