package com.dheeraj.ai.auth.controller;

import com.dheeraj.ai.auth.dto.AnalysisResponse;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.service.DecisionIntelligenceService;
import com.dheeraj.ai.auth.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Analysis", description = "Dataset Statistical Analysis Endpoints")
@RestController
@RequestMapping("/api/analysis")
@PreAuthorize("hasAnyRole('USER','ADMIN')")
public class AnalysisController {

    private final DecisionIntelligenceService decisionService;
    private final UserService userService;

    public AnalysisController(DecisionIntelligenceService decisionService, UserService userService) {
        this.decisionService = decisionService;
        this.userService = userService;
    }

    @Operation(summary = "Execute statistical analysis and generate AI insights for a dataset")
    @PostMapping("/dataset/{datasetId}")
    public AnalysisResponse runAnalysis(Authentication authentication, @PathVariable Long datasetId) {
        User user = userService.getUserByEmail(authentication.getName());
        return decisionService.analyzeDataset(datasetId, user);
    }

    @Operation(summary = "Get latest statistical analysis for a dataset")
    @GetMapping("/dataset/{datasetId}")
    public AnalysisResponse getAnalysisByDataset(Authentication authentication, @PathVariable Long datasetId) {
        User user = userService.getUserByEmail(authentication.getName());
        return decisionService.getAnalysisByDataset(datasetId, user);
    }

    @Operation(summary = "Get specific analysis result by ID")
    @GetMapping("/{analysisId}")
    public AnalysisResponse getAnalysisById(Authentication authentication, @PathVariable Long analysisId) {
        User user = userService.getUserByEmail(authentication.getName());
        return decisionService.getAnalysisById(analysisId, user);
    }
}
