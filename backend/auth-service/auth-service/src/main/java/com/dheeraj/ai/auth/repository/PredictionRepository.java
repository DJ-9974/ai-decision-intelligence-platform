package com.dheeraj.ai.auth.repository;

import com.dheeraj.ai.auth.entity.AnalysisResult;
import com.dheeraj.ai.auth.entity.Dataset;
import com.dheeraj.ai.auth.entity.Prediction;
import com.dheeraj.ai.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PredictionRepository extends JpaRepository<Prediction, Long> {
    List<Prediction> findByDatasetOrderByCreatedAtDesc(Dataset dataset);
    List<Prediction> findByAnalysisResult(AnalysisResult analysisResult);
    List<Prediction> findByUserOrderByCreatedAtDesc(User user);
    Optional<Prediction> findByIdAndUser(Long id, User user);
    void deleteByDataset(Dataset dataset);
}
