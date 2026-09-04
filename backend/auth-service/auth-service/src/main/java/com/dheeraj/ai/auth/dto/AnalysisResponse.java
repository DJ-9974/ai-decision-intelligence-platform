package com.dheeraj.ai.auth.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnalysisResponse {
    private Long id;
    private Long datasetId;
    private String datasetName;
    private Integer totalRows;
    private Integer totalColumns;
    private Integer missingValuesCount;
    private Integer duplicateRowsCount;
    private Object summaryStats;
    private Object correlationMatrix;
    private Object trends;
    private LocalDateTime createdAt;
}
