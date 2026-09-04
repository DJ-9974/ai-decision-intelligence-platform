package com.dheeraj.ai.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDataExportDto {

    private String exportVersion;
    private LocalDateTime exportedAt;
    private AccountInfo account;
    private List<DatasetInfo> datasets;
    private List<AnalysisInfo> analysisResults;
    private List<InsightInfo> insights;
    private List<PredictionInfo> predictions;
    private List<NotificationInfo> notifications;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AccountInfo {
        private Long id;
        private String firstName;
        private String lastName;
        private String email;
        private String role;
        private boolean emailVerified;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DatasetInfo {
        private Long id;
        private String originalFilename;
        private String filename;
        private Long fileSize;
        private Integer rowCount;
        private Integer columnCount;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AnalysisInfo {
        private Long id;
        private Long datasetId;
        private Integer totalRows;
        private Integer totalColumns;
        private Integer missingValuesCount;
        private Integer duplicateRowsCount;
        private Object summaryStats;
        private Object correlationMatrix;
        private Object trends;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class InsightInfo {
        private Long id;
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

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PredictionInfo {
        private Long id;
        private Long datasetId;
        private String targetColumn;
        private String predictorColumn;
        private String modelType;
        private Object metrics;
        private Object forecastPoints;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NotificationInfo {
        private Long id;
        private String title;
        private String message;
        private String category;
        private boolean read;
        private LocalDateTime createdAt;
    }
}
