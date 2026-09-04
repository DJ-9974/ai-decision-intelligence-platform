package com.dheeraj.ai.auth.controller;

import com.dheeraj.ai.auth.dto.*;
import com.dheeraj.ai.auth.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Authentication", description = "Authentication and Security Endpoints")
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    @Operation(summary = "Register new user")
    @PostMapping("/register")
    public ApiResponse register(@Valid @RequestBody RegisterRequest request) {
        return userService.register(request);
    }

    @Operation(summary = "Authenticate user and issue JWT access & refresh tokens")
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return userService.login(request);
    }

    @Operation(summary = "Refresh JWT access token using refresh token")
    @PostMapping("/refresh")
    public LoginResponse refreshToken(@Valid @RequestBody RefreshTokenRequest request) {
        return userService.refreshToken(request);
    }

    @Operation(summary = "Logout user and invalidate refresh token")
    @PostMapping("/logout")
    public ApiResponse logout(@Valid @RequestBody RefreshTokenRequest request) {
        return userService.logout(request);
    }

    @Operation(summary = "Verify user email address using 6-digit OTP")
    @PostMapping("/verify-email")
    public ApiResponse verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        return userService.verifyEmail(request);
    }

    @Operation(summary = "Resend 6-digit email verification OTP")
    @PostMapping("/resend-verification")
    public ApiResponse resendVerification(@Valid @RequestBody ResendVerificationRequest request) {
        return userService.resendVerification(request);
    }

    @Operation(summary = "Request password reset email dispatch")
    @PostMapping("/forgot-password")
    public ApiResponse forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return userService.forgotPassword(request);
    }

    @Operation(summary = "Verify 6-digit password reset OTP")
    @PostMapping("/verify-reset-otp")
    public ApiResponse verifyResetOtp(@Valid @RequestBody VerifyResetOtpRequest request) {
        return userService.verifyResetOtp(request);
    }

    @Operation(summary = "Resend 6-digit password reset OTP")
    @PostMapping("/resend-reset-otp")
    public ApiResponse resendResetOtp(@Valid @RequestBody ResendVerificationRequest request) {
        return userService.resendResetOtp(request);
    }

    @Operation(summary = "Reset password using reset OTP or token")
    @PostMapping("/reset-password")
    public ApiResponse resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return userService.resetPassword(request);
    }
}