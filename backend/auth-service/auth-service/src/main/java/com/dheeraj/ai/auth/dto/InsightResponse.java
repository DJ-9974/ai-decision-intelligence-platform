package com.dheeraj.ai.auth.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InsightResponse {
    private Long id;
    private Long analysisId;
    private Long datasetId;
    private String title;
    private String summary;
    private Object keyFindings;
    private Object metrics;
    private Object anomalies;
    private Object riskIndicators;
    private Object recommendations;
    private LocalDateTime createdAt;
}
