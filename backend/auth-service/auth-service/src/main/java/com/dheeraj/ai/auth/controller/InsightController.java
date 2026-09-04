package com.dheeraj.ai.auth.controller;

import com.dheeraj.ai.auth.dto.InsightResponse;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.service.DecisionIntelligenceService;
import com.dheeraj.ai.auth.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "AI Insights", description = "AI Decision Support Insights Endpoints")
@RestController
@RequestMapping("/api/insights")
@PreAuthorize("hasAnyRole('USER','ADMIN')")
public class InsightController {

    private final DecisionIntelligenceService decisionService;
    private final UserService userService;

    public InsightController(DecisionIntelligenceService decisionService, UserService userService) {
        this.decisionService = decisionService;
        this.userService = userService;
    }

    @Operation(summary = "Get all AI insights for current user")
    @GetMapping
    public List<InsightResponse> getUserInsights(Authentication authentication) {
        User user = userService.getUserByEmail(authentication.getName());
        return decisionService.getUserInsights(user);
    }

    @Operation(summary = "Get AI insights generated for a specific dataset")
    @GetMapping("/dataset/{datasetId}")
    public List<InsightResponse> getInsightsByDataset(Authentication authentication, @PathVariable Long datasetId) {
        User user = userService.getUserByEmail(authentication.getName());
        return decisionService.getInsightsByDataset(datasetId, user);
    }

    @Operation(summary = "Generate/refresh AI insights for a specific dataset")
    @PostMapping("/dataset/{datasetId}")
    public InsightResponse generateInsights(Authentication authentication, @PathVariable Long datasetId) {
        User user = userService.getUserByEmail(authentication.getName());
        return decisionService.generateInsightsForDataset(datasetId, user);
    }
}
