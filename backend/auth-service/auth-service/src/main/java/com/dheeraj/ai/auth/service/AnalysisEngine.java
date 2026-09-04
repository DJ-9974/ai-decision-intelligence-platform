package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.entity.Dataset;
import com.dheeraj.ai.auth.entity.DatasetColumn;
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
public class AnalysisEngine {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Data
    @Builder
    public static class ColumnSummaryStats {
        private String column;
        private String dataType;
        private int count;
        private int missingCount;
        private double mean;
        private double stdDev;
        private double min;
        private double median;
        private double max;
    }

    @Data
    @Builder
    public static class AnalysisOutput {
        private int totalRows;
        private int totalColumns;
        private int missingValuesCount;
        private int duplicateRowsCount;
        private Map<String, ColumnSummaryStats> summaryStats;
        private Map<String, Map<String, Double>> correlationMatrix;
        private Map<String, String> trends;
        private String summaryStatsJson;
        private String correlationMatrixJson;
        private String trendsJson;
    }

    public AnalysisOutput runAnalysis(Dataset dataset) throws Exception {
        List<CSVRecord> records;
        List<String> headers;

        CSVFormat format = CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true).setIgnoreSurroundingSpaces(true).get();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(new FileInputStream(dataset.getStoragePath()), StandardCharsets.UTF_8));
             CSVParser parser = CSVParser.parse(reader, format)) {
            headers = new ArrayList<>(parser.getHeaderNames());
            records = parser.getRecords();
        }

        int totalRows = records.size();
        int totalColumns = headers.size();
        int totalMissing = 0;

        // Detect duplicate rows using set of raw line representations
        Set<String> uniqueRows = new HashSet<>();
        int duplicateCount = 0;
        for (CSVRecord record : records) {
            String rowStr = record.toList().toString();
            if (!uniqueRows.add(rowStr)) {
                duplicateCount++;
            }
        }

        // Collect numerical values and calculate missing values per column
        Map<String, List<Double>> numericData = new LinkedHashMap<>();
        Map<String, ColumnSummaryStats> statsMap = new LinkedHashMap<>();
        Map<String, String> trendsMap = new LinkedHashMap<>();

        for (DatasetColumn col : dataset.getColumns()) {
            String colName = col.getColumnName();
            List<Double> values = new ArrayList<>();
            int colMissing = 0;

            for (CSVRecord record : records) {
                String valStr = record.isMapped(colName) ? record.get(colName) : null;
                if (valStr == null || valStr.trim().isEmpty()) {
                    colMissing++;
                } else if ("NUMERIC".equalsIgnoreCase(col.getDataType())) {
                    try {
                        values.add(Double.parseDouble(valStr.trim()));
                    } catch (NumberFormatException ignored) {}
                }
            }

            totalMissing += colMissing;

            if ("NUMERIC".equalsIgnoreCase(col.getDataType()) && !values.isEmpty()) {
                numericData.put(colName, values);
                ColumnSummaryStats stats = calculateStats(colName, col.getDataType(), values, colMissing);
                statsMap.put(colName, stats);

                // Basic trend analysis
                if (values.size() >= 2) {
                    double first = values.get(0);
                    double last = values.get(values.size() - 1);
                    double pctChange = first != 0 ? ((last - first) / Math.abs(first)) * 100.0 : 0.0;
                    String trendDesc = pctChange > 5.0 ? "UPWARD (+ " + String.format("%.2f", pctChange) + "%)" :
                            (pctChange < -5.0 ? "DOWNWARD (" + String.format("%.2f", pctChange) + "%)" : "STABLE");
                    trendsMap.put(colName, trendDesc);
                } else {
                    trendsMap.put(colName, "INSUFFICIENT_DATA");
                }
            }
        }

        // Calculate Pearson Correlation Matrix for numeric columns
        Map<String, Map<String, Double>> correlationMatrix = calculateCorrelationMatrix(numericData);

        String summaryStatsJson = objectMapper.writeValueAsString(statsMap);
        String correlationMatrixJson = objectMapper.writeValueAsString(correlationMatrix);
        String trendsJson = objectMapper.writeValueAsString(trendsMap);

        return AnalysisOutput.builder()
                .totalRows(totalRows)
                .totalColumns(totalColumns)
                .missingValuesCount(totalMissing)
                .duplicateRowsCount(duplicateCount)
                .summaryStats(statsMap)
                .correlationMatrix(correlationMatrix)
                .trends(trendsMap)
                .summaryStatsJson(summaryStatsJson)
                .correlationMatrixJson(correlationMatrixJson)
                .trendsJson(trendsJson)
                .build();
    }

    private ColumnSummaryStats calculateStats(String colName, String dataType, List<Double> values, int missingCount) {
        int count = values.size();
        double sum = 0.0;
        double min = Double.MAX_VALUE;
        double max = -Double.MAX_VALUE;

        for (double v : values) {
            sum += v;
            if (v < min) min = v;
            if (v > max) max = v;
        }

        double mean = count > 0 ? sum / count : 0.0;

        // Variance & standard deviation
        double varSum = 0.0;
        for (double v : values) {
            varSum += Math.pow(v - mean, 2);
        }
        double stdDev = count > 1 ? Math.sqrt(varSum / (count - 1)) : 0.0;

        // Median
        List<Double> sorted = new ArrayList<>(values);
        Collections.sort(sorted);
        double median = 0.0;
        if (!sorted.isEmpty()) {
            int middle = sorted.size() / 2;
            if (sorted.size() % 2 == 1) {
                median = sorted.get(middle);
            } else {
                median = (sorted.get(middle - 1) + sorted.get(middle)) / 2.0;
            }
        }

        return ColumnSummaryStats.builder()
                .column(colName)
                .dataType(dataType)
                .count(count)
                .missingCount(missingCount)
                .mean(round(mean))
                .stdDev(round(stdDev))
                .min(round(min))
                .median(round(median))
                .max(round(max))
                .build();
    }

    private Map<String, Map<String, Double>> calculateCorrelationMatrix(Map<String, List<Double>> numericData) {
        Map<String, Map<String, Double>> matrix = new LinkedHashMap<>();
        List<String> cols = new ArrayList<>(numericData.keySet());

        for (String col1 : cols) {
            Map<String, Double> row = new LinkedHashMap<>();
            List<Double> v1 = numericData.get(col1);
            for (String col2 : cols) {
                List<Double> v2 = numericData.get(col2);
                double corr = calculatePearsonCorrelation(v1, v2);
                row.put(col2, round(corr));
            }
            matrix.put(col1, row);
        }
        return matrix;
    }

    private double calculatePearsonCorrelation(List<Double> x, List<Double> y) {
        int n = Math.min(x.size(), y.size());
        if (n <= 1) return 0.0;

        double sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
        for (int i = 0; i < n; i++) {
            double xi = x.get(i);
            double yi = y.get(i);
            sumX += xi;
            sumY += yi;
            sumXY += xi * yi;
            sumX2 += xi * xi;
            sumY2 += yi * yi;
        }

        double numerator = n * sumXY - sumX * sumY;
        double denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

        return denominator == 0 ? 0.0 : numerator / denominator;
    }

    private double round(double val) {
        return Math.round(val * 100.0) / 100.0;
    }
}
