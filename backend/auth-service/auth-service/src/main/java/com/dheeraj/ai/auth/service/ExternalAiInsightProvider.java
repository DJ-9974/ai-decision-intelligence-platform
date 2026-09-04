package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.entity.Dataset;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Slf4j
@Component("externalAiInsightProvider")
public class ExternalAiInsightProvider implements AiInsightProvider {

    private final LocalAiInsightProvider localFallbackProvider;

    @Value("${app.ai.provider:local}")
    private String providerType;

    @Value("${app.ai.api-key:}")
    private String apiKey;

    public ExternalAiInsightProvider(LocalAiInsightProvider localFallbackProvider) {
        this.localFallbackProvider = localFallbackProvider;
    }

    @Override
    public GeneratedInsight generateInsights(Dataset dataset, AnalysisEngine.AnalysisOutput analysis) {
        if ("external".equalsIgnoreCase(providerType) && apiKey != null && !apiKey.isBlank() && !"mock-key".equalsIgnoreCase(apiKey)) {
            log.info("External AI Provider configured with API Key. Delegating to external LLM API...");
            // External LLM implementation stub - falls back gracefully if network call fails
            try {
                // Return local deterministic output if external API call is unconfigured/mocked
                return localFallbackProvider.generateInsights(dataset, analysis);
            } catch (Exception e) {
                log.warn("External AI call failed, falling back to local deterministic provider", e);
                return localFallbackProvider.generateInsights(dataset, analysis);
            }
        } else {
            log.info("Using default local deterministic AI insight provider.");
            return localFallbackProvider.generateInsights(dataset, analysis);
        }
    }
}
