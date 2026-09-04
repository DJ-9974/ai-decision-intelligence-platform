package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.entity.Dataset;
import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.Map;

public interface AiInsightProvider {

    @Data
    @Builder
    class GeneratedInsight {
        private String title;
        private String summary;
        private List<String> keyFindings;
        private Map<String, Object> metrics;
        private List<String> anomalies;
        private List<String> riskIndicators;
        private List<String> recommendations;
        private String keyFindingsJson;
        private String metricsJson;
        private String anomaliesJson;
        private String riskIndicatorsJson;
        private String recommendationsJson;
    }

    GeneratedInsight generateInsights(Dataset dataset, AnalysisEngine.AnalysisOutput analysis);
}
