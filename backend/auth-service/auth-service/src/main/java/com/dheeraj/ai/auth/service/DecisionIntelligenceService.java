package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.dto.*;
import com.dheeraj.ai.auth.entity.*;
import com.dheeraj.ai.auth.exception.BadRequestException;
import com.dheeraj.ai.auth.exception.ResourceNotFoundException;
import com.dheeraj.ai.auth.repository.AnalysisResultRepository;
import com.dheeraj.ai.auth.repository.InsightRepository;
import com.dheeraj.ai.auth.repository.PredictionRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
public class DecisionIntelligenceService {

    private final DatasetService datasetService;
    private final AnalysisEngine analysisEngine;
    private final PredictionEngine predictionEngine;
    private final AiInsightProvider aiInsightProvider;
    private final AnalysisResultRepository analysisResultRepository;
    private final InsightRepository insightRepository;
    private final PredictionRepository predictionRepository;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public DecisionIntelligenceService(DatasetService datasetService,
                                       AnalysisEngine analysisEngine,
                                       PredictionEngine predictionEngine,
                                       @Qualifier("externalAiInsightProvider") AiInsightProvider aiInsightProvider,
                                       AnalysisResultRepository analysisResultRepository,
                                       InsightRepository insightRepository,
                                       PredictionRepository predictionRepository,
                                       NotificationService notificationService) {
        this.datasetService = datasetService;
        this.analysisEngine = analysisEngine;
        this.predictionEngine = predictionEngine;
        this.aiInsightProvider = aiInsightProvider;
        this.analysisResultRepository = analysisResultRepository;
        this.insightRepository = insightRepository;
        this.predictionRepository = predictionRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public AnalysisResponse analyzeDataset(Long datasetId, User user) {
        Dataset dataset = datasetService.getDatasetEntity(datasetId, user);

        try {
            AnalysisEngine.AnalysisOutput output = analysisEngine.runAnalysis(dataset);

            AnalysisResult result = AnalysisResult.builder()
                    .dataset(dataset)
                    .user(user)
                    .totalRows(output.getTotalRows())
                    .totalColumns(output.getTotalColumns())
                    .missingValuesCount(output.getMissingValuesCount())
                    .duplicateRowsCount(output.getDuplicateRowsCount())
                    .summaryStatsJson(output.getSummaryStatsJson())
                    .correlationMatrixJson(output.getCorrelationMatrixJson())
                    .trendsJson(output.getTrendsJson())
                    .build();

            result = analysisResultRepository.save(result);

            // Generate AI insights
            AiInsightProvider.GeneratedInsight genInsight = aiInsightProvider.generateInsights(dataset, output);

            Insight insight = Insight.builder()
                    .analysisResult(result)
                    .dataset(dataset)
                    .user(user)
                    .title(genInsight.getTitle())
                    .summary(genInsight.getSummary())
                    .keyFindingsJson(genInsight.getKeyFindingsJson())
                    .metricsJson(genInsight.getMetricsJson())
                    .anomaliesJson(genInsight.getAnomaliesJson())
                    .riskIndicatorsJson(genInsight.getRiskIndicatorsJson())
                    .recommendationsJson(genInsight.getRecommendationsJson())
                    .build();

            insightRepository.save(insight);

            notificationService.sendNotification(user, "Analysis Complete",
                    "Analysis and AI Insights generated for " + dataset.getOriginalFilename(), "ANALYTICS");

            return mapToAnalysisResponse(result, output);

        } catch (Exception e) {
            log.error("Failed dataset analysis", e);
            throw new BadRequestException("Analysis failed: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public AnalysisResponse getAnalysisByDataset(Long datasetId, User user) {
        Dataset dataset = datasetService.getDatasetEntity(datasetId, user);
        Optional<AnalysisResult> resultOpt = analysisResultRepository.findTopByDatasetOrderByCreatedAtDesc(dataset);

        if (resultOpt.isPresent()) {
            return mapToAnalysisResponse(resultOpt.get());
        } else {
            return analyzeDataset(datasetId, user);
        }
    }

    @Transactional(readOnly = true)
    public AnalysisResponse getAnalysisById(Long analysisId, User user) {
        AnalysisResult result = analysisResultRepository.findByIdAndUser(analysisId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Analysis result not found with ID: " + analysisId));
        return mapToAnalysisResponse(result);
    }

    @Transactional(readOnly = true)
    public List<InsightResponse> getInsightsByDataset(Long datasetId, User user) {
        Dataset dataset = datasetService.getDatasetEntity(datasetId, user);
        return insightRepository.findByDatasetOrderByCreatedAtDesc(dataset)
                .stream()
                .map(this::mapToInsightResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public InsightResponse generateInsightsForDataset(Long datasetId, User user) {
        Dataset dataset = datasetService.getDatasetEntity(datasetId, user);
        AnalysisResult analysisResult = analysisResultRepository.findTopByDatasetOrderByCreatedAtDesc(dataset)
                .orElseGet(() -> {
                    AnalysisResponse resp = analyzeDataset(datasetId, user);
                    return analysisResultRepository.findById(resp.getId()).orElseThrow();
                });

        try {
            AnalysisEngine.AnalysisOutput output = analysisEngine.runAnalysis(dataset);
            AiInsightProvider.GeneratedInsight genInsight = aiInsightProvider.generateInsights(dataset, output);

            Insight insight = Insight.builder()
                    .analysisResult(analysisResult)
                    .dataset(dataset)
                    .user(user)
                    .title(genInsight.getTitle())
                    .summary(genInsight.getSummary())
                    .keyFindingsJson(genInsight.getKeyFindingsJson())
                    .metricsJson(genInsight.getMetricsJson())
                    .anomaliesJson(genInsight.getAnomaliesJson())
                    .riskIndicatorsJson(genInsight.getRiskIndicatorsJson())
                    .recommendationsJson(genInsight.getRecommendationsJson())
                    .build();

            insight = insightRepository.save(insight);

            notificationService.sendNotification(user, "AI Insights Generated",
                    "New AI decision support insights synthesized for " + dataset.getOriginalFilename(), "INSIGHTS");

            return mapToInsightResponse(insight);
        } catch (Exception e) {
            log.error("Failed insight generation", e);
            throw new BadRequestException("Insight generation failed: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<InsightResponse> getUserInsights(User user) {
        return insightRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(this::mapToInsightResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public PredictionResponse generatePrediction(Long datasetId, PredictionRequest request, User user) {
        Dataset dataset = datasetService.getDatasetEntity(datasetId, user);
        AnalysisResult analysisResult = analysisResultRepository.findTopByDatasetOrderByCreatedAtDesc(dataset)
                .orElseGet(() -> {
                    AnalysisResponse resp = analyzeDataset(datasetId, user);
                    return analysisResultRepository.findById(resp.getId()).orElseThrow();
                });

        try {
            PredictionEngine.PredictionOutput output = predictionEngine.generatePrediction(
                    dataset,
                    request.getTargetColumn(),
                    request.getPredictorColumn(),
                    request.getModelType()
            );

            Prediction prediction = Prediction.builder()
                    .analysisResult(analysisResult)
                    .dataset(dataset)
                    .user(user)
                    .targetColumn(output.getTargetColumn())
                    .predictorColumn(output.getPredictorColumn())
                    .modelType(output.getModelType())
                    .metricsJson(output.getMetricsJson())
                    .forecastPointsJson(output.getForecastPointsJson())
                    .build();

            prediction = predictionRepository.save(prediction);

            notificationService.sendNotification(user, "Prediction Forecast Generated",
                    "Prediction model built for column '" + request.getTargetColumn() + "' in " + dataset.getOriginalFilename(), "PREDICTION");

            return mapToPredictionResponse(prediction, output);

        } catch (Exception e) {
            log.error("Failed prediction generation", e);
            throw new BadRequestException("Prediction failed: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<PredictionResponse> getPredictionsByDataset(Long datasetId, User user) {
        Dataset dataset = datasetService.getDatasetEntity(datasetId, user);
        return predictionRepository.findByDatasetOrderByCreatedAtDesc(dataset)
                .stream()
                .map(this::mapToPredictionResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<PredictionResponse> getUserPredictions(User user) {
        return predictionRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(this::mapToPredictionResponse)
                .collect(Collectors.toList());
    }

    private AnalysisResponse mapToAnalysisResponse(AnalysisResult entity) {
        try {
            Object summaryStats = entity.getSummaryStatsJson() != null ? objectMapper.readValue(entity.getSummaryStatsJson(), Object.class) : null;
            Object correlationMatrix = entity.getCorrelationMatrixJson() != null ? objectMapper.readValue(entity.getCorrelationMatrixJson(), Object.class) : null;
            Object trends = entity.getTrendsJson() != null ? objectMapper.readValue(entity.getTrendsJson(), Object.class) : null;

            return AnalysisResponse.builder()
                    .id(entity.getId())
                    .datasetId(entity.getDataset().getId())
                    .datasetName(entity.getDataset().getOriginalFilename())
                    .totalRows(entity.getTotalRows())
                    .totalColumns(entity.getTotalColumns())
                    .missingValuesCount(entity.getMissingValuesCount())
                    .duplicateRowsCount(entity.getDuplicateRowsCount())
                    .summaryStats(summaryStats)
                    .correlationMatrix(correlationMatrix)
                    .trends(trends)
                    .createdAt(entity.getCreatedAt())
                    .build();
        } catch (Exception e) {
            throw new RuntimeException("Error mapping analysis response", e);
        }
    }

    private AnalysisResponse mapToAnalysisResponse(AnalysisResult entity, AnalysisEngine.AnalysisOutput output) {
        return AnalysisResponse.builder()
                .id(entity.getId())
                .datasetId(entity.getDataset().getId())
                .datasetName(entity.getDataset().getOriginalFilename())
                .totalRows(entity.getTotalRows())
                .totalColumns(entity.getTotalColumns())
                .missingValuesCount(entity.getMissingValuesCount())
                .duplicateRowsCount(entity.getDuplicateRowsCount())
                .summaryStats(output.getSummaryStats())
                .correlationMatrix(output.getCorrelationMatrix())
                .trends(output.getTrends())
                .createdAt(entity.getCreatedAt())
                .build();
    }

    private InsightResponse mapToInsightResponse(Insight insight) {
        try {
            return InsightResponse.builder()
                    .id(insight.getId())
                    .analysisId(insight.getAnalysisResult().getId())
                    .datasetId(insight.getDataset().getId())
                    .title(insight.getTitle())
                    .summary(insight.getSummary())
                    .keyFindings(insight.getKeyFindingsJson() != null ? objectMapper.readValue(insight.getKeyFindingsJson(), Object.class) : null)
                    .metrics(insight.getMetricsJson() != null ? objectMapper.readValue(insight.getMetricsJson(), Object.class) : null)
                    .anomalies(insight.getAnomaliesJson() != null ? objectMapper.readValue(insight.getAnomaliesJson(), Object.class) : null)
                    .riskIndicators(insight.getRiskIndicatorsJson() != null ? objectMapper.readValue(insight.getRiskIndicatorsJson(), Object.class) : null)
                    .recommendations(insight.getRecommendationsJson() != null ? objectMapper.readValue(insight.getRecommendationsJson(), Object.class) : null)
                    .createdAt(insight.getCreatedAt())
                    .build();
        } catch (Exception e) {
            throw new RuntimeException("Error mapping insight response", e);
        }
    }

    private PredictionResponse mapToPredictionResponse(Prediction prediction) {
        try {
            return PredictionResponse.builder()
                    .id(prediction.getId())
                    .analysisId(prediction.getAnalysisResult().getId())
                    .datasetId(prediction.getDataset().getId())
                    .targetColumn(prediction.getTargetColumn())
                    .predictorColumn(prediction.getPredictorColumn())
                    .modelType(prediction.getModelType())
                    .metrics(prediction.getMetricsJson() != null ? objectMapper.readValue(prediction.getMetricsJson(), Object.class) : null)
                    .forecastPoints(prediction.getForecastPointsJson() != null ? objectMapper.readValue(prediction.getForecastPointsJson(), Object.class) : null)
                    .createdAt(prediction.getCreatedAt())
                    .build();
        } catch (Exception e) {
            throw new RuntimeException("Error mapping prediction response", e);
        }
    }

    private PredictionResponse mapToPredictionResponse(Prediction prediction, PredictionEngine.PredictionOutput output) {
        return PredictionResponse.builder()
                .id(prediction.getId())
                .analysisId(prediction.getAnalysisResult().getId())
                .datasetId(prediction.getDataset().getId())
                .targetColumn(prediction.getTargetColumn())
                .predictorColumn(prediction.getPredictorColumn())
                .modelType(prediction.getModelType())
                .metrics(output.getMetrics())
                .forecastPoints(output.getForecastPoints())
                .createdAt(prediction.getCreatedAt())
                .build();
    }
}
