package com.dheeraj.ai.auth.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PredictionResponse {
    private Long id;
    private Long analysisId;
    private Long datasetId;
    private String targetColumn;
    private String predictorColumn;
    private String modelType;
    private Object metrics;
    private Object forecastPoints;
    private LocalDateTime createdAt;
}
