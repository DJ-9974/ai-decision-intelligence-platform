package com.dheeraj.ai.auth.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "analysis_results")
public class AnalysisResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dataset_id", nullable = false)
    private Dataset dataset;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "total_rows", nullable = false)
    private Integer totalRows;

    @Column(name = "total_columns", nullable = false)
    private Integer totalColumns;

    @Builder.Default
    @Column(name = "missing_values_count", nullable = false)
    private Integer missingValuesCount = 0;

    @Builder.Default
    @Column(name = "duplicate_rows_count", nullable = false)
    private Integer duplicateRowsCount = 0;

    @Column(name = "summary_stats_json", columnDefinition = "TEXT")
    private String summaryStatsJson;

    @Column(name = "correlation_matrix_json", columnDefinition = "TEXT")
    private String correlationMatrixJson;

    @Column(name = "trends_json", columnDefinition = "TEXT")
    private String trendsJson;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
