package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.entity.Dataset;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.Builder;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.FileInputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Slf4j
@Component
public class PredictionEngine {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Data
    @Builder
    public static class ForecastPoint {
        private int step;
        private double predictedValue;
        private double lowerBound;
        private double upperBound;
    }

    @Data
    @Builder
    public static class PredictionOutput {
        private String targetColumn;
        private String predictorColumn;
        private String modelType;
        private Map<String, Object> metrics;
        private List<ForecastPoint> forecastPoints;
        private String metricsJson;
        private String forecastPointsJson;
    }

    public PredictionOutput generatePrediction(Dataset dataset, String targetColumn, String predictorColumn, String modelType) throws Exception {
        List<Double> yValues = new ArrayList<>();
        List<Double> xValues = new ArrayList<>();

        CSVFormat format = CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true).setIgnoreSurroundingSpaces(true).get();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(new FileInputStream(dataset.getStoragePath()), StandardCharsets.UTF_8));
             CSVParser parser = CSVParser.parse(reader, format)) {
            
            int stepCounter = 1;
            for (CSVRecord record : parser.getRecords()) {
                if (record.isMapped(targetColumn)) {
                    String yStr = record.get(targetColumn);
                    if (yStr != null && !yStr.trim().isEmpty()) {
                        try {
                            double y = Double.parseDouble(yStr.trim());
                            yValues.add(y);

                            if (predictorColumn != null && record.isMapped(predictorColumn)) {
                                String xStr = record.get(predictorColumn);
                                if (xStr != null && !xStr.trim().isEmpty()) {
                                    xValues.add(Double.parseDouble(xStr.trim()));
                                } else {
                                    xValues.add((double) stepCounter);
                                }
                            } else {
                                xValues.add((double) stepCounter);
                            }
                            stepCounter++;
                        } catch (NumberFormatException ignored) {}
                    }
                }
            }
        }

        if (yValues.size() < 2) {
            throw new IllegalArgumentException("Target column '" + targetColumn + "' does not contain sufficient numerical data for prediction.");
        }

        int n = yValues.size();
        double sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
        for (int i = 0; i < n; i++) {
            double x = xValues.get(i);
            double y = yValues.get(i);
            sumX += x;
            sumY += y;
            sumXY += x * y;
            sumX2 += x * x;
        }

        double slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        double intercept = (sumY - slope * sumX) / n;

        // Calculate R-squared and error metrics
        double meanY = sumY / n;
        double ssTot = 0, ssRes = 0, maeSum = 0;
        for (int i = 0; i < n; i++) {
            double x = xValues.get(i);
            double y = yValues.get(i);
            double pred = slope * x + intercept;
            ssTot += Math.pow(y - meanY, 2);
            ssRes += Math.pow(y - pred, 2);
            maeSum += Math.abs(y - pred);
        }

        double rSquared = ssTot == 0 ? 1.0 : 1.0 - (ssRes / ssTot);
        double mae = maeSum / n;
        double rmse = Math.sqrt(ssRes / n);

        // Generate 5 forecast steps with predictor step delta scaling
        List<ForecastPoint> forecasts = new ArrayList<>();
        double lastX = xValues.get(n - 1);
        double stepDelta = 1.0;
        if (predictorColumn != null && n >= 2) {
            double minX = xValues.get(0);
            double maxX = xValues.get(n - 1);
            double range = maxX - minX;
            if (range > 0) {
                stepDelta = range / (n - 1);
            }
        }

        for (int i = 1; i <= 5; i++) {
            double nextX = lastX + (i * stepDelta);
            double predVal = slope * nextX + intercept;
            forecasts.add(ForecastPoint.builder()
                    .step(i)
                    .predictedValue(round(predVal))
                    .lowerBound(round(predVal - 1.96 * rmse))
                    .upperBound(round(predVal + 1.96 * rmse))
                    .build());
        }


        Map<String, Object> metricsMap = new LinkedHashMap<>();
        metricsMap.put("slope", round(slope));
        metricsMap.put("intercept", round(intercept));
        metricsMap.put("rSquared", round(rSquared));
        metricsMap.put("mae", round(mae));
        metricsMap.put("rmse", round(rmse));
        metricsMap.put("dataPoints", n);

        String effectiveModelType = modelType != null ? modelType : "LINEAR_REGRESSION";

        return PredictionOutput.builder()
                .targetColumn(targetColumn)
                .predictorColumn(predictorColumn != null ? predictorColumn : "TIME_INDEX")
                .modelType(effectiveModelType)
                .metrics(metricsMap)
                .forecastPoints(forecasts)
                .metricsJson(objectMapper.writeValueAsString(metricsMap))
                .forecastPointsJson(objectMapper.writeValueAsString(forecasts))
                .build();
    }

    private double round(double val) {
        return Math.round(val * 100.0) / 100.0;
    }
}
