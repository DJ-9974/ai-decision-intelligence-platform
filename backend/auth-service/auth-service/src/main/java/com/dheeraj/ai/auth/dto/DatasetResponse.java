package com.dheeraj.ai.auth.dto;

import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DatasetResponse {
    private Long id;
    private String filename;
    private String originalFilename;
    private Long fileSize;
    private Integer rowCount;
    private Integer columnCount;
    private List<DatasetColumnDto> columns;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
