package com.dheeraj.ai.auth.controller;

import com.dheeraj.ai.auth.dto.ApiResponse;
import com.dheeraj.ai.auth.dto.DatasetResponse;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.service.DatasetService;
import com.dheeraj.ai.auth.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Tag(name = "Datasets", description = "Dataset Upload & Management Endpoints")
@RestController
@RequestMapping("/api/datasets")
@PreAuthorize("hasAnyRole('USER','ADMIN')")
public class DatasetController {

    private final DatasetService datasetService;
    private final UserService userService;

    public DatasetController(DatasetService datasetService, UserService userService) {
        this.datasetService = datasetService;
        this.userService = userService;
    }

    @Operation(summary = "Upload structured CSV dataset")
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DatasetResponse uploadDataset(Authentication authentication,
                                          @RequestParam("file") MultipartFile file) {
        User user = userService.getUserByEmail(authentication.getName());
        return datasetService.uploadDataset(file, user);
    }

    @Operation(summary = "List all uploaded datasets for current user")
    @GetMapping
    public List<DatasetResponse> getUserDatasets(Authentication authentication) {
        User user = userService.getUserByEmail(authentication.getName());
        return datasetService.getUserDatasets(user);
    }

    @Operation(summary = "Get dataset metadata details by ID")
    @GetMapping("/{id}")
    public DatasetResponse getDatasetById(Authentication authentication, @PathVariable Long id) {
        User user = userService.getUserByEmail(authentication.getName());
        return datasetService.getDatasetById(id, user);
    }

    @Operation(summary = "Delete uploaded dataset by ID")
    @DeleteMapping("/{id}")
    public ApiResponse deleteDataset(Authentication authentication, @PathVariable Long id) {
        User user = userService.getUserByEmail(authentication.getName());
        datasetService.deleteDataset(id, user);
        return new ApiResponse(true, "Dataset deleted successfully");
    }
}
