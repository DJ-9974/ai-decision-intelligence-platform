package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.dto.DatasetColumnDto;
import com.dheeraj.ai.auth.dto.DatasetResponse;
import com.dheeraj.ai.auth.entity.Dataset;
import com.dheeraj.ai.auth.entity.DatasetColumn;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.exception.BadRequestException;
import com.dheeraj.ai.auth.exception.ResourceNotFoundException;
import com.dheeraj.ai.auth.repository.AnalysisResultRepository;
import com.dheeraj.ai.auth.repository.DatasetColumnRepository;
import com.dheeraj.ai.auth.repository.DatasetRepository;
import com.dheeraj.ai.auth.repository.InsightRepository;
import com.dheeraj.ai.auth.repository.PredictionRepository;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
public class DatasetService {

    private final DatasetRepository datasetRepository;
    private final DatasetColumnRepository datasetColumnRepository;
    private final AnalysisResultRepository analysisResultRepository;
    private final InsightRepository insightRepository;
    private final PredictionRepository predictionRepository;

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    public DatasetService(DatasetRepository datasetRepository,
                          DatasetColumnRepository datasetColumnRepository,
                          AnalysisResultRepository analysisResultRepository,
                          InsightRepository insightRepository,
                          PredictionRepository predictionRepository) {
        this.datasetRepository = datasetRepository;
        this.datasetColumnRepository = datasetColumnRepository;
        this.analysisResultRepository = analysisResultRepository;
        this.insightRepository = insightRepository;
        this.predictionRepository = predictionRepository;
    }

    @Transactional
    public DatasetResponse uploadDataset(MultipartFile file, User user) {
        if (file.isEmpty()) {
            throw new BadRequestException("Uploaded file is empty");
        }

        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || (!originalFilename.endsWith(".csv") && !originalFilename.endsWith(".txt"))) {
            throw new BadRequestException("Only CSV datasets are currently supported");
        }

        try {
            Path uploadPath = Paths.get(uploadDir);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            String storedFilename = UUID.randomUUID() + "_" + originalFilename;
            Path filePath = uploadPath.resolve(storedFilename);
            Files.copy(file.getInputStream(), filePath);

            // Read & parse CSV metadata
            List<String> headers;
            List<CSVRecord> records;
            CSVFormat format = CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true).setIgnoreSurroundingSpaces(true).get();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8));
                 CSVParser csvParser = CSVParser.parse(reader, format)) {
                headers = new ArrayList<>(csvParser.getHeaderNames());
                records = csvParser.getRecords();
            }

            if (headers.isEmpty()) {
                throw new BadRequestException("CSV file contains no headers");
            }

            int rowCount = records.size();
            int columnCount = headers.size();

            Dataset dataset = Dataset.builder()
                    .user(user)
                    .filename(storedFilename)
                    .originalFilename(originalFilename)
                    .fileSize(file.getSize())
                    .rowCount(rowCount)
                    .columnCount(columnCount)
                    .storagePath(filePath.toAbsolutePath().toString())
                    .build();

            dataset = datasetRepository.save(dataset);

            // Process dataset columns
            List<DatasetColumn> columns = new ArrayList<>();
            for (String header : headers) {
                int missingCount = 0;
                List<String> sampleList = new ArrayList<>();
                boolean isNumeric = true;

                for (CSVRecord record : records) {
                    String val = record.isMapped(header) ? record.get(header) : null;
                    if (val == null || val.trim().isEmpty()) {
                        missingCount++;
                    } else {
                        if (sampleList.size() < 5) {
                            sampleList.add(val.trim());
                        }
                        if (isNumeric) {
                            try {
                                Double.parseDouble(val.trim());
                            } catch (NumberFormatException e) {
                                isNumeric = false;
                            }
                        }
                    }
                }

                DatasetColumn column = DatasetColumn.builder()
                        .dataset(dataset)
                        .columnName(header)
                        .dataType(isNumeric ? "NUMERIC" : "TEXT")
                        .missingCount(missingCount)
                        .sampleValues(String.join(", ", sampleList))
                        .build();

                columns.add(column);
            }

            datasetColumnRepository.saveAll(columns);
            dataset.setColumns(columns);

            return mapToResponse(dataset);

        } catch (IOException e) {
            log.error("Failed to process dataset upload", e);
            throw new BadRequestException("Failed to process dataset file: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<DatasetResponse> getUserDatasets(User user) {
        return datasetRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public DatasetResponse getDatasetById(Long id, User user) {
        Dataset dataset = datasetRepository.findByIdAndUser(id, user)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with ID: " + id));
        return mapToResponse(dataset);
    }

    @Transactional(readOnly = true)
    public Dataset getDatasetEntity(Long id, User user) {
        return datasetRepository.findByIdAndUser(id, user)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with ID: " + id));
    }

    @Transactional
    public void deleteDataset(Long id, User user) {
        Dataset dataset = getDatasetEntity(id, user);
        try {
            Path path = Paths.get(dataset.getStoragePath());
            Files.deleteIfExists(path);
        } catch (IOException e) {
            log.warn("Could not delete file at path: {}", dataset.getStoragePath());
        }
        insightRepository.deleteByDataset(dataset);
        predictionRepository.deleteByDataset(dataset);
        analysisResultRepository.deleteByDataset(dataset);
        datasetRepository.delete(dataset);
    }

    public DatasetResponse mapToResponse(Dataset dataset) {
        List<DatasetColumnDto> colDtos = dataset.getColumns() != null ?
                dataset.getColumns().stream().map(c -> DatasetColumnDto.builder()
                        .id(c.getId())
                        .columnName(c.getColumnName())
                        .dataType(c.getDataType())
                        .missingCount(c.getMissingCount())
                        .sampleValues(c.getSampleValues())
                        .build()).collect(Collectors.toList()) : Collections.emptyList();

        return DatasetResponse.builder()
                .id(dataset.getId())
                .filename(dataset.getFilename())
                .originalFilename(dataset.getOriginalFilename())
                .fileSize(dataset.getFileSize())
                .rowCount(dataset.getRowCount())
                .columnCount(dataset.getColumnCount())
                .columns(colDtos)
                .createdAt(dataset.getCreatedAt())
                .updatedAt(dataset.getUpdatedAt())
                .build();
    }
}
