package com.dheeraj.ai.auth;

import com.dheeraj.ai.auth.entity.Dataset;
import com.dheeraj.ai.auth.entity.DatasetColumn;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.service.AnalysisEngine;
import com.dheeraj.ai.auth.service.LocalAiInsightProvider;
import com.dheeraj.ai.auth.service.PredictionEngine;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.File;
import java.io.FileWriter;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class DecisionIntelligenceTest {

    private AnalysisEngine analysisEngine;
    private PredictionEngine predictionEngine;
    private LocalAiInsightProvider localAiInsightProvider;
    private File tempCsvFile;
    private Dataset dataset;

    @BeforeEach
    void setUp() throws Exception {
        analysisEngine = new AnalysisEngine();
        predictionEngine = new PredictionEngine();
        localAiInsightProvider = new LocalAiInsightProvider();

        tempCsvFile = File.createTempFile("test_data", ".csv");
        try (FileWriter writer = new FileWriter(tempCsvFile)) {
            writer.write("month,sales,expenses\n");
            writer.write("1,100,80\n");
            writer.write("2,120,85\n");
            writer.write("3,150,90\n");
            writer.write("4,180,95\n");
            writer.write("5,210,100\n");
        }

        User user = User.builder().id(1L).email("test@example.com").build();

        List<DatasetColumn> columns = new ArrayList<>();
        columns.add(DatasetColumn.builder().columnName("month").dataType("NUMERIC").build());
        columns.add(DatasetColumn.builder().columnName("sales").dataType("NUMERIC").build());
        columns.add(DatasetColumn.builder().columnName("expenses").dataType("NUMERIC").build());

        dataset = Dataset.builder()
                .id(1L)
                .user(user)
                .filename(tempCsvFile.getName())
                .originalFilename("test_data.csv")
                .fileSize(tempCsvFile.length())
                .rowCount(5)
                .columnCount(3)
                .storagePath(tempCsvFile.getAbsolutePath())
                .columns(columns)
                .build();
    }

    @Test
    void testStatisticalAnalysisEngine() throws Exception {
        AnalysisEngine.AnalysisOutput output = analysisEngine.runAnalysis(dataset);

        assertEquals(5, output.getTotalRows());
        assertEquals(3, output.getTotalColumns());
        assertEquals(0, output.getMissingValuesCount());
        assertEquals(0, output.getDuplicateRowsCount());

        assertNotNull(output.getSummaryStats().get("sales"));
        assertEquals(152.0, output.getSummaryStats().get("sales").getMean());
        assertEquals(100.0, output.getSummaryStats().get("sales").getMin());
        assertEquals(210.0, output.getSummaryStats().get("sales").getMax());
    }

    @Test
    void testPredictionEngine() throws Exception {
        PredictionEngine.PredictionOutput output = predictionEngine.generatePrediction(dataset, "sales", "month", "LINEAR_REGRESSION");

        assertNotNull(output);
        assertEquals("sales", output.getTargetColumn());
        assertEquals(5, output.getForecastPoints().size());
        assertTrue(output.getForecastPoints().get(0).getPredictedValue() > 210.0);
    }

    @Test
    void testLocalAiInsightProvider() throws Exception {
        AnalysisEngine.AnalysisOutput output = analysisEngine.runAnalysis(dataset);
        LocalAiInsightProvider.GeneratedInsight insight = localAiInsightProvider.generateInsights(dataset, output);

        assertNotNull(insight);
        assertNotNull(insight.getTitle());
        assertFalse(insight.getKeyFindings().isEmpty());
        assertFalse(insight.getRecommendations().isEmpty());
    }
}
