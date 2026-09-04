package com.dheeraj.ai.auth.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DatasetColumnDto {
    private Long id;
    private String columnName;
    private String dataType;
    private Integer missingCount;
    private String sampleValues;
}
