package com.dheeraj.ai.auth.controller;

import com.dheeraj.ai.auth.dto.PredictionRequest;
import com.dheeraj.ai.auth.dto.PredictionResponse;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.service.DecisionIntelligenceService;
import com.dheeraj.ai.auth.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Predictions", description = "Trend & Regression Forecasting Endpoints")
@RestController
@RequestMapping("/api/predictions")
@PreAuthorize("hasAnyRole('USER','ADMIN')")
public class PredictionController {

    private final DecisionIntelligenceService decisionService;
    private final UserService userService;

    public PredictionController(DecisionIntelligenceService decisionService, UserService userService) {
        this.decisionService = decisionService;
        this.userService = userService;
    }

    @Operation(summary = "Generate trend/regression predictions for a target column in a dataset")
    @PostMapping("/dataset/{datasetId}")
    public PredictionResponse generatePrediction(Authentication authentication,
                                                 @PathVariable Long datasetId,
                                                 @Valid @RequestBody PredictionRequest request) {
        User user = userService.getUserByEmail(authentication.getName());
        return decisionService.generatePrediction(datasetId, request, user);
    }

    @Operation(summary = "Get predictions generated for a specific dataset")
    @GetMapping("/dataset/{datasetId}")
    public List<PredictionResponse> getPredictionsByDataset(Authentication authentication, @PathVariable Long datasetId) {
        User user = userService.getUserByEmail(authentication.getName());
        return decisionService.getPredictionsByDataset(datasetId, user);
    }

    @Operation(summary = "Get all predictions for current user")
    @GetMapping
    public List<PredictionResponse> getUserPredictions(Authentication authentication) {
        User user = userService.getUserByEmail(authentication.getName());
        return decisionService.getUserPredictions(user);
    }
}
