package com.dheeraj.ai.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PredictionRequest {

    @NotBlank(message = "Target column is required")
    private String targetColumn;

    private String predictorColumn;

    private String modelType; // E.g., LINEAR_REGRESSION, TREND_FORECAST, MOVING_AVERAGE
}
