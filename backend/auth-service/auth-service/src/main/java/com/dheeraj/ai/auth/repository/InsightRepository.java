package com.dheeraj.ai.auth.repository;

import com.dheeraj.ai.auth.entity.AnalysisResult;
import com.dheeraj.ai.auth.entity.Dataset;
import com.dheeraj.ai.auth.entity.Insight;
import com.dheeraj.ai.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InsightRepository extends JpaRepository<Insight, Long> {
    List<Insight> findByDatasetOrderByCreatedAtDesc(Dataset dataset);
    List<Insight> findByAnalysisResult(AnalysisResult analysisResult);
    List<Insight> findByUserOrderByCreatedAtDesc(User user);
    Optional<Insight> findByIdAndUser(Long id, User user);
    void deleteByDataset(Dataset dataset);
}
