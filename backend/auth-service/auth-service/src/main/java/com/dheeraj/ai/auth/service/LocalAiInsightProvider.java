package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.entity.Dataset;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.*;

@Slf4j
@Component("localAiInsightProvider")
public class LocalAiInsightProvider implements AiInsightProvider {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public GeneratedInsight generateInsights(Dataset dataset, AnalysisEngine.AnalysisOutput analysis) {
        List<String> keyFindings = new ArrayList<>();
        Map<String, Object> metrics = new LinkedHashMap<>();
        List<String> anomalies = new ArrayList<>();
        List<String> riskIndicators = new ArrayList<>();
        List<String> recommendations = new ArrayList<>();

        int totalRows = analysis.getTotalRows();
        int totalCols = analysis.getTotalColumns();
        int missingValues = analysis.getMissingValuesCount();
        int duplicates = analysis.getDuplicateRowsCount();

        metrics.put("totalRecords", totalRows);
        metrics.put("attributesCount", totalCols);
        metrics.put("missingValuesTotal", missingValues);
        metrics.put("duplicateRecordsTotal", duplicates);
        double completenessScore = totalRows * totalCols > 0 ?
                Math.round((1.0 - ((double) missingValues / (totalRows * totalCols))) * 100.0 * 100.0) / 100.0 : 100.0;
        metrics.put("dataQualityScore", completenessScore + "%");

        keyFindings.add("Dataset contains " + totalRows + " records across " + totalCols + " attributes.");
        keyFindings.add("Overall Data Completeness Score is evaluated at " + completenessScore + "%.");

        if (duplicates > 0) {
            riskIndicators.add("Identified " + duplicates + " duplicate rows in the dataset.");
            recommendations.add("Deduplicate dataset records to improve model precision and avoid biased statistical estimates.");
        }

        if (missingValues > 0) {
            riskIndicators.add("Dataset has " + missingValues + " missing values across records.");
            recommendations.add("Apply mean/median imputation or record filtering for columns with missing values.");
        } else {
            keyFindings.add("Zero missing values detected; data integrity is clean.");
        }

        // Analyze summary stats & correlations
        Map<String, AnalysisEngine.ColumnSummaryStats> stats = analysis.getSummaryStats();
        if (stats != null && !stats.isEmpty()) {
            for (Map.Entry<String, AnalysisEngine.ColumnSummaryStats> entry : stats.entrySet()) {
                AnalysisEngine.ColumnSummaryStats s = entry.getValue();
                if (s.getStdDev() > s.getMean() * 0.75 && s.getMean() > 0) {
                    anomalies.add("High dispersion detected in column '" + entry.getKey() + "' (StdDev=" + String.format("%.2f", s.getStdDev()) + ", Mean=" + String.format("%.2f", s.getMean()) + ").");
                }
            }
        }

        Map<String, Map<String, Double>> corr = analysis.getCorrelationMatrix();
        boolean hasStrongCorr = false;
        Set<String> processedPairs = new HashSet<>();
        if (corr != null) {
            for (String col1 : corr.keySet()) {
                for (String col2 : corr.get(col1).keySet()) {
                    if (!col1.equals(col2)) {
                        String pairKey = col1.compareTo(col2) < 0 ? col1 + "||" + col2 : col2 + "||" + col1;
                        if (!processedPairs.contains(pairKey)) {
                            processedPairs.add(pairKey);
                            double val = corr.get(col1).get(col2);
                            if (Math.abs(val) > 0.7) {
                                keyFindings.add("Strong correlation detected between '" + col1 + "' and '" + col2 + "' (r = " + String.format("%.2f", val) + ").");
                                hasStrongCorr = true;
                            }
                        }
                    }
                }
            }
        }

        if (hasStrongCorr) {
            keyFindings.add("STATISTICAL DISCLAIMER: Empirical correlation (|r|) measures mathematical association between variables but does not establish causal direction or proven causality.");
            recommendations.add("Utilize identified strong correlations for predictive modeling, but validate underlying causal mechanisms before operational action.");
        } else {
            recommendations.add("Utilize identified statistical metrics to establish predictive regression baselines for target attributes.");
        }

        String title = "Executive Decision Intelligence Report: " + dataset.getOriginalFilename();
        String summary = "Automated AI decision synthesis completed for dataset '" + dataset.getOriginalFilename() +
                "'. Data quality score: " + completenessScore + "%. Key statistical anomalies and strategic recommendations have been extracted.";

        try {
            return GeneratedInsight.builder()
                    .title(title)
                    .summary(summary)
                    .keyFindings(keyFindings)
                    .metrics(metrics)
                    .anomalies(anomalies)
                    .riskIndicators(riskIndicators)
                    .recommendations(recommendations)
                    .keyFindingsJson(objectMapper.writeValueAsString(keyFindings))
                    .metricsJson(objectMapper.writeValueAsString(metrics))
                    .anomaliesJson(objectMapper.writeValueAsString(anomalies))
                    .riskIndicatorsJson(objectMapper.writeValueAsString(riskIndicators))
                    .recommendationsJson(objectMapper.writeValueAsString(recommendations))
                    .build();
        } catch (Exception e) {
            log.error("Error serializing insight json", e);
            throw new RuntimeException("Failed to generate AI insights JSON", e);
        }
    }
}

