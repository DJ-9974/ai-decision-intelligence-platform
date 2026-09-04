package com.dheeraj.ai.auth.controller;

import com.dheeraj.ai.auth.dto.ApiResponse;
import com.dheeraj.ai.auth.dto.ChangePasswordRequest;
import com.dheeraj.ai.auth.dto.UpdateProfileRequest;
import com.dheeraj.ai.auth.dto.UserDataExportDto;
import com.dheeraj.ai.auth.dto.UserProfileResponse;
import com.dheeraj.ai.auth.dto.VerifyPasswordChangeOtpRequest;
import com.dheeraj.ai.auth.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@Tag(name = "User Management", description = "Authenticated User Profile Endpoints")
@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasAnyRole('USER','ADMIN')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @Operation(summary = "Get current authenticated user profile")
    @GetMapping("/me")
    public UserProfileResponse currentUser(Authentication authentication) {
        return userService.getProfile(authentication.getName());
    }

    @Operation(summary = "Update current user profile (first name, last name)")
    @PutMapping("/profile")
    public UserProfileResponse updateProfile(Authentication authentication,
                                             @Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(authentication.getName(), request);
    }

    @Operation(summary = "Initiate password change request (validates current password & sends OTP)")
    @PutMapping("/change-password")
    public ApiResponse changePassword(Authentication authentication,
                                      @Valid @RequestBody ChangePasswordRequest request) {
        return userService.requestPasswordChange(authentication.getName(), request);
    }

    @Operation(summary = "Initiate password change request (validates current password & sends OTP)")
    @PostMapping("/change-password/request")
    public ApiResponse requestPasswordChange(Authentication authentication,
                                             @Valid @RequestBody ChangePasswordRequest request) {
        return userService.requestPasswordChange(authentication.getName(), request);
    }

    @Operation(summary = "Resend password change OTP code")
    @PostMapping("/change-password/resend")
    public ApiResponse resendPasswordChangeOtp(Authentication authentication) {
        return userService.resendPasswordChangeOtp(authentication.getName());
    }

    @Operation(summary = "Verify OTP and complete password change")
    @PostMapping("/change-password/verify")
    public ApiResponse verifyPasswordChangeOtp(Authentication authentication,
                                            @Valid @RequestBody VerifyPasswordChangeOtpRequest request) {
        return userService.verifyPasswordChangeOtp(authentication.getName(), request);
    }

    @Operation(summary = "Download complete user data export (JSON attachment)")
    @GetMapping("/me/export")
    public org.springframework.http.ResponseEntity<UserDataExportDto> exportUserData(Authentication authentication) {
        UserDataExportDto export = userService.exportUserData(authentication.getName());
        String dateStr = java.time.LocalDate.now().toString();
        String filename = "vyqor-my-data-" + dateStr + ".json";

        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_TYPE, org.springframework.http.MediaType.APPLICATION_JSON_VALUE)
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(export);
    }
}