package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.dto.*;
import com.dheeraj.ai.auth.entity.*;
import com.dheeraj.ai.auth.exception.BadRequestException;
import com.dheeraj.ai.auth.exception.EmailAlreadyExistsException;
import com.dheeraj.ai.auth.exception.ResourceNotFoundException;
import com.dheeraj.ai.auth.exception.UnauthorizedException;
import com.dheeraj.ai.auth.repository.*;
import com.dheeraj.ai.auth.security.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final EmailVerificationTokenRepository emailVerificationTokenRepository;
    private final PasswordChangeTokenRepository passwordChangeTokenRepository;
    private final NotificationRepository notificationRepository;
    private final DatasetRepository datasetRepository;
    private final DatasetColumnRepository datasetColumnRepository;
    private final AnalysisResultRepository analysisResultRepository;
    private final InsightRepository insightRepository;
    private final PredictionRepository predictionRepository;
    private final NotificationService notificationService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${jwt.expiration:3600000}")
    private long jwtExpiration;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       RefreshTokenService refreshTokenService,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordResetTokenRepository passwordResetTokenRepository,
                       EmailVerificationTokenRepository emailVerificationTokenRepository,
                       PasswordChangeTokenRepository passwordChangeTokenRepository,
                       NotificationRepository notificationRepository,
                       DatasetRepository datasetRepository,
                       DatasetColumnRepository datasetColumnRepository,
                       AnalysisResultRepository analysisResultRepository,
                       InsightRepository insightRepository,
                       PredictionRepository predictionRepository,
                       NotificationService notificationService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.emailVerificationTokenRepository = emailVerificationTokenRepository;
        this.passwordChangeTokenRepository = passwordChangeTokenRepository;
        this.notificationRepository = notificationRepository;
        this.datasetRepository = datasetRepository;
        this.datasetColumnRepository = datasetColumnRepository;
        this.analysisResultRepository = analysisResultRepository;
        this.insightRepository = insightRepository;
        this.predictionRepository = predictionRepository;
        this.notificationService = notificationService;
    }

    private String generate6DigitOtp() {
        int number = secureRandom.nextInt(1000000);
        return String.format("%06d", number);
    }

    @Transactional
    public ApiResponse register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        Optional<User> existingUserOpt = userRepository.findByEmail(email);

        if (existingUserOpt.isPresent()) {
            User existingUser = existingUserOpt.get();

            // CASE B: Existing VERIFIED email
            if (Boolean.TRUE.equals(existingUser.getEmailVerified())) {
                throw new EmailAlreadyExistsException("An account with this email already exists.");
            }

            // CASE C: Existing UNVERIFIED email - Resend OTP & Update details
            existingUser.setFirstName(request.getFirstName());
            existingUser.setLastName(request.getLastName());
            existingUser.setPassword(passwordEncoder.encode(request.getPassword()));
            userRepository.save(existingUser);

            emailVerificationTokenRepository.deleteByUser(existingUser);
            String otp = generate6DigitOtp();
            EmailVerificationToken tokenEntity = EmailVerificationToken.builder()
                    .token(otp)
                    .user(existingUser)
                    .expiryDate(LocalDateTime.now().plusMinutes(10))
                    .verified(false)
                    .build();
            emailVerificationTokenRepository.save(tokenEntity);

            notificationService.sendEmailVerificationOtp(existingUser, otp);

            return new ApiResponse(true, "EMAIL_UNVERIFIED_OTP_RESENT: Account exists but is unverified. A new verification OTP has been sent to your email.");
        }

        // CASE A: NEW EMAIL
        User user = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.USER)
                .enabled(true)
                .accountNonLocked(true)
                .emailVerified(false)
                .build();

        userRepository.save(user);

        // Generate 6-digit email verification OTP
        emailVerificationTokenRepository.deleteByUser(user);
        String otp = generate6DigitOtp();
        EmailVerificationToken tokenEntity = EmailVerificationToken.builder()
                .token(otp)
                .user(user)
                .expiryDate(LocalDateTime.now().plusMinutes(10))
                .verified(false)
                .build();
        emailVerificationTokenRepository.save(tokenEntity);

        notificationService.sendEmailVerificationOtp(user, otp);

        return new ApiResponse(true, "User registered successfully. Please check your email for the verification OTP.");
    }

    @Transactional
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail().trim().toLowerCase())
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        if (!Boolean.TRUE.equals(user.getEnabled())) {
            throw new UnauthorizedException("Account is disabled. Please contact support.");
        }

        if (!Boolean.TRUE.equals(user.getAccountNonLocked())) {
            throw new UnauthorizedException("Account is locked. Please contact administrator.");
        }

        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new UnauthorizedException("EMAIL_NOT_VERIFIED: Please verify your email address before logging in.");
        }

        String accessToken = jwtService.generateToken(user);
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user);

        return new LoginResponse(
                true,
                "Login successful",
                accessToken,
                refreshToken.getToken(),
                jwtExpiration
        );
    }

    @Transactional
    public LoginResponse refreshToken(RefreshTokenRequest request) {
        RefreshToken refreshToken = refreshTokenService.verifyRefreshToken(request.getRefreshToken());
        User user = refreshToken.getUser();

        if (!Boolean.TRUE.equals(user.getEnabled()) || !Boolean.TRUE.equals(user.getAccountNonLocked())) {
            throw new UnauthorizedException("Account is disabled or locked");
        }

        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new UnauthorizedException("EMAIL_NOT_VERIFIED: Please verify your email address.");
        }

        String newAccessToken = jwtService.generateToken(user);
        RefreshToken rotatedRefreshToken = refreshTokenService.createRefreshToken(user);

        return new LoginResponse(
                true,
                "Token refreshed successfully",
                newAccessToken,
                rotatedRefreshToken.getToken(),
                jwtExpiration
        );
    }

    @Transactional
    public ApiResponse logout(RefreshTokenRequest request) {
        RefreshToken refreshToken = refreshTokenService.verifyRefreshToken(request.getRefreshToken());
        refreshTokenService.deleteRefreshToken(refreshToken.getUser());
        return new ApiResponse(true, "Logout successful");
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(String email) {
        User user = getUserByEmail(email);
        return mapToProfileResponse(user);
    }

    @Transactional
    public UserProfileResponse updateProfile(String email, UpdateProfileRequest request) {
        User user = getUserByEmail(email);
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        userRepository.save(user);
        return mapToProfileResponse(user);
    }

    @Transactional
    public ApiResponse changePassword(String email, ChangePasswordRequest request) {
        return requestPasswordChange(email, request);
    }

    @Transactional
    public ApiResponse requestPasswordChange(String email, ChangePasswordRequest request) {
        User user = getUserByEmail(email);

        // 1. Current password verification
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("INVALID_PASSWORD: Current password is incorrect.");
        }

        // 2. New password validation
        String newPass = request.getNewPassword() != null ? request.getNewPassword().trim() : "";
        if (newPass.isBlank() || newPass.length() < 6) {
            throw new BadRequestException("INVALID_PASSWORD: New password must be at least 6 characters.");
        }

        if (request.getConfirmPassword() != null && !request.getConfirmPassword().trim().isEmpty() && !request.getConfirmPassword().trim().equals(newPass)) {
            throw new BadRequestException("PASSWORD_MISMATCH: New password and confirmation do not match.");
        }

        if (passwordEncoder.matches(newPass, user.getPassword())) {
            throw new BadRequestException("SAME_PASSWORD: New password cannot be the same as your current password.");
        }

        // 3. Resend Cooldown Check (60 seconds)
        passwordChangeTokenRepository.findTopByUserOrderByExpiryDateDesc(user).ifPresent(existingToken -> {
            LocalDateTime createdAt = existingToken.getCreatedAt();
            if (createdAt != null && createdAt.isAfter(LocalDateTime.now().minusSeconds(60))) {
                long secondsRemaining = 60 - java.time.Duration.between(createdAt, LocalDateTime.now()).getSeconds();
                throw new BadRequestException(String.format("RESEND_COOLDOWN: Please wait %d seconds before requesting another code.", secondsRemaining > 0 ? secondsRemaining : 1));
            }
        });

        // 4. Delete existing tokens & Save new token
        passwordChangeTokenRepository.deleteByUser(user);

        String otp = generate6DigitOtp();
        String candidatePasswordHash = passwordEncoder.encode(newPass);

        PasswordChangeToken tokenEntity = PasswordChangeToken.builder()
                .token(otp)
                .user(user)
                .newPasswordHash(candidatePasswordHash)
                .expiryDate(LocalDateTime.now().plusMinutes(10))
                .used(false)
                .createdAt(LocalDateTime.now())
                .build();

        passwordChangeTokenRepository.save(tokenEntity);

        // 5. Send OTP via Email & Notification
        notificationService.sendPasswordChangeOtp(user, otp);

        return new ApiResponse(true, "Verification code sent to your registered email.");
    }

    @Transactional
    public ApiResponse resendPasswordChangeOtp(String email) {
        User user = getUserByEmail(email);

        PasswordChangeToken existingToken = passwordChangeTokenRepository.findTopByUserOrderByExpiryDateDesc(user)
                .orElseThrow(() -> new BadRequestException("NO_PENDING_REQUEST: No active password change request found. Please submit request again."));

        LocalDateTime createdAt = existingToken.getCreatedAt();
        if (createdAt != null && createdAt.isAfter(LocalDateTime.now().minusSeconds(60))) {
            long secondsRemaining = 60 - java.time.Duration.between(createdAt, LocalDateTime.now()).getSeconds();
            throw new BadRequestException(String.format("RESEND_COOLDOWN: Please wait %d seconds before requesting another code.", secondsRemaining > 0 ? secondsRemaining : 1));
        }

        passwordChangeTokenRepository.deleteByUser(user);

        String newOtp = generate6DigitOtp();
        PasswordChangeToken newTokenEntity = PasswordChangeToken.builder()
                .token(newOtp)
                .user(user)
                .newPasswordHash(existingToken.getNewPasswordHash())
                .expiryDate(LocalDateTime.now().plusMinutes(10))
                .used(false)
                .createdAt(LocalDateTime.now())
                .build();

        passwordChangeTokenRepository.save(newTokenEntity);
        notificationService.sendPasswordChangeOtp(user, newOtp);

        return new ApiResponse(true, "Verification code resent to your registered email.");
    }

    @Transactional
    public ApiResponse verifyPasswordChangeOtp(String email, VerifyPasswordChangeOtpRequest request) {
        User user = getUserByEmail(email);

        String otpCode = request.getOtp() != null ? request.getOtp().trim() : "";
        if (otpCode.length() != 6) {
            throw new BadRequestException("INVALID_OTP: OTP must be 6 digits.");
        }

        PasswordChangeToken token = passwordChangeTokenRepository.findTopByUserOrderByExpiryDateDesc(user)
                .orElseThrow(() -> new BadRequestException("INVALID_OTP: No password change OTP found for this account."));

        if (!token.getToken().equals(otpCode)) {
            throw new BadRequestException("INVALID_OTP: The verification code entered is incorrect.");
        }

        if (Boolean.TRUE.equals(token.getUsed())) {
            throw new BadRequestException("OTP_ALREADY_USED: This verification code has already been used.");
        }

        if (token.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("OTP_EXPIRED: Verification code has expired. Please request a new code.");
        }

        // Apply Password Change
        user.setPassword(token.getNewPasswordHash());
        userRepository.save(user);

        // Mark OTP used
        token.setUsed(true);
        passwordChangeTokenRepository.save(token);

        // Revoke all refresh tokens for session security
        refreshTokenRepository.deleteByUser(user);

        notificationService.sendNotification(user, "Password Changed Successfully",
                "Your password was successfully updated via email OTP verification. Any active refresh sessions were revoked.", "SECURITY");

        return new ApiResponse(true, "Password changed successfully. Please log in with your new password.");
    }

    @Transactional
    public ApiResponse forgotPassword(ForgotPasswordRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("EMAIL_NOT_FOUND: Email doesn't exist."));

        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new BadRequestException("EMAIL_NOT_VERIFIED: Please verify your email before resetting your password.");
        }

        passwordResetTokenRepository.deleteByUser(user);
        String resetOtp = generate6DigitOtp();
        PasswordResetToken token = PasswordResetToken.builder()
                .token(resetOtp)
                .user(user)
                .expiryDate(LocalDateTime.now().plusMinutes(10))
                .used(false)
                .build();
        passwordResetTokenRepository.save(token);

        notificationService.sendPasswordResetEmail(user, resetOtp);

        return new ApiResponse(true, "RESET_CODE_SENT: Password reset code has been sent to your email.");
    }

    @Transactional
    public ApiResponse verifyResetOtp(VerifyResetOtpRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        String otpCode = request.getOtp().trim();

        User user = getUserByEmail(email);
        PasswordResetToken token = passwordResetTokenRepository.findTopByUserOrderByExpiryDateDesc(user)
                .orElseThrow(() -> new BadRequestException("INVALID_OTP: Invalid or expired password reset code"));

        if (!token.getToken().equals(otpCode)) {
            throw new BadRequestException("INVALID_OTP: Invalid password reset code");
        }

        if (Boolean.TRUE.equals(token.getUsed())) {
            throw new BadRequestException("OTP_ALREADY_USED: Password reset code has already been used");
        }

        if (token.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("OTP_EXPIRED: Password reset code has expired");
        }

        return new ApiResponse(true, "Password reset code verified successfully.");
    }

    @Transactional
    public ApiResponse resendResetOtp(ResendVerificationRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        User user = getUserByEmail(email);

        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new BadRequestException("EMAIL_NOT_VERIFIED: Please verify your email before resetting your password.");
        }

        // Rate limiting check: 60s cooldown
        passwordResetTokenRepository.findTopByUserOrderByExpiryDateDesc(user).ifPresent(existingToken -> {
            LocalDateTime createdAt = existingToken.getExpiryDate().minusMinutes(10);
            if (createdAt.plusSeconds(60).isAfter(LocalDateTime.now())) {
                throw new BadRequestException("OTP_RATE_LIMITED: Please wait 60 seconds before requesting a new reset code.");
            }
        });

        passwordResetTokenRepository.deleteByUser(user);
        String resetOtp = generate6DigitOtp();
        PasswordResetToken token = PasswordResetToken.builder()
                .token(resetOtp)
                .user(user)
                .expiryDate(LocalDateTime.now().plusMinutes(10))
                .used(false)
                .build();
        passwordResetTokenRepository.save(token);

        notificationService.sendPasswordResetEmail(user, resetOtp);
        return new ApiResponse(true, "RESET_CODE_SENT: A new password reset code has been sent to your email.");
    }

    @Transactional
    public ApiResponse resetPassword(ResetPasswordRequest request) {
        String otpCode = request.getOtp() != null ? request.getOtp().trim() : (request.getToken() != null ? request.getToken().trim() : "");
        if (otpCode.isBlank()) {
            throw new BadRequestException("INVALID_OTP: Password reset code is required");
        }

        PasswordResetToken token = passwordResetTokenRepository.findByToken(otpCode)
                .orElseThrow(() -> new BadRequestException("INVALID_OTP: Invalid or expired password reset code"));

        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            if (!token.getUser().getEmail().equalsIgnoreCase(request.getEmail().trim())) {
                throw new BadRequestException("INVALID_OTP: Password reset code does not match this email address");
            }
        }

        if (Boolean.TRUE.equals(token.getUsed())) {
            throw new BadRequestException("OTP_ALREADY_USED: Password reset code has already been used");
        }

        if (token.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("OTP_EXPIRED: Password reset code has expired");
        }

        User user = token.getUser();
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        token.setUsed(true);
        passwordResetTokenRepository.save(token);

        // Revoke all existing refresh tokens for security
        refreshTokenRepository.deleteByUser(user);

        notificationService.sendNotification(user, "Password Reset Successful", "Your password has been reset successfully.", "SECURITY");
        return new ApiResponse(true, "PASSWORD_RESET_SUCCESS: Password reset successfully. Please log in with your new password.");
    }

    @Transactional
    public ApiResponse verifyEmail(VerifyEmailRequest request) {
        String otpCode = request.getOtp() != null ? request.getOtp().trim() : (request.getToken() != null ? request.getToken().trim() : "");
        if (otpCode.isBlank()) {
            throw new BadRequestException("INVALID_OTP: OTP code is required");
        }

        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            userRepository.findByEmail(request.getEmail().trim().toLowerCase()).ifPresent(u -> {
                if (Boolean.TRUE.equals(u.getEmailVerified())) {
                    throw new BadRequestException("EMAIL_ALREADY_VERIFIED: Email is already verified");
                }
            });
        }

        EmailVerificationToken token = emailVerificationTokenRepository.findByToken(otpCode)
                .orElseThrow(() -> new BadRequestException("INVALID_OTP: Invalid or expired verification OTP"));

        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            if (!token.getUser().getEmail().equalsIgnoreCase(request.getEmail().trim())) {
                throw new BadRequestException("INVALID_OTP: Verification OTP does not match this email address");
            }
        }

        if (Boolean.TRUE.equals(token.getVerified())) {
            throw new BadRequestException("OTP_ALREADY_USED: Verification OTP has already been used");
        }

        if (token.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("OTP_EXPIRED: Verification OTP has expired");
        }

        User user = token.getUser();
        user.setEmailVerified(true);
        userRepository.save(user);

        token.setVerified(true);
        emailVerificationTokenRepository.save(token);

        return new ApiResponse(true, "Email verified successfully");
    }

    @Transactional
    public ApiResponse resendVerification(ResendVerificationRequest request) {
        User user = getUserByEmail(request.getEmail().trim().toLowerCase());

        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            return new ApiResponse(true, "EMAIL_ALREADY_VERIFIED: Email is already verified");
        }

        // Rate limiting check: max 1 OTP request per 60 seconds
        emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(user).ifPresent(existingToken -> {
            LocalDateTime createdAt = existingToken.getExpiryDate().minusMinutes(10);
            if (createdAt.plusSeconds(60).isAfter(LocalDateTime.now())) {
                throw new BadRequestException("OTP_RATE_LIMITED: Please wait 60 seconds before requesting a new verification OTP.");
            }
        });

        emailVerificationTokenRepository.deleteByUser(user);
        String newOtp = generate6DigitOtp();
        EmailVerificationToken tokenEntity = EmailVerificationToken.builder()
                .token(newOtp)
                .user(user)
                .expiryDate(LocalDateTime.now().plusMinutes(10))
                .verified(false)
                .build();
        emailVerificationTokenRepository.save(tokenEntity);

        notificationService.sendEmailVerificationOtp(user, newOtp);

        return new ApiResponse(true, "Verification OTP has been resent to your email.");
    }

    // Admin endpoints - MUST DISPLAY ONLY VERIFIED USERS
    @Transactional(readOnly = true)
    public List<UserAdminResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .filter(u -> Boolean.TRUE.equals(u.getEmailVerified()))
                .map(this::mapToAdminResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UserAdminResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
        return mapToAdminResponse(user);
    }

    @Transactional
    public UserAdminResponse toggleUserEnabled(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
        user.setEnabled(!Boolean.TRUE.equals(user.getEnabled()));
        userRepository.save(user);
        return mapToAdminResponse(user);
    }

    @Transactional
    public UserAdminResponse toggleUserLocked(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
        user.setAccountNonLocked(!Boolean.TRUE.equals(user.getAccountNonLocked()));
        userRepository.save(user);
        return mapToAdminResponse(user);
    }

    @Transactional
    public UserAdminResponse updateUserRole(Long id, UpdateUserRoleRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
        user.setRole(request.getRole());
        userRepository.save(user);
        return mapToAdminResponse(user);
    }

    @Transactional
    public ApiResponse deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));

        if ("kollidheeraj22@gmail.com".equalsIgnoreCase(user.getEmail())) {
            throw new BadRequestException("The primary administrator account (kollidheeraj22@gmail.com) cannot be deleted.");
        }

        // 1. Delete dependent authentication & reset tokens
        emailVerificationTokenRepository.deleteByUser(user);
        passwordResetTokenRepository.deleteByUser(user);
        refreshTokenRepository.deleteByUser(user);

        // 2. Delete notifications
        notificationRepository.deleteByUser(user);

        // 3. Delete user's datasets & dependent records
        List<Dataset> userDatasets = datasetRepository.findByUserOrderByCreatedAtDesc(user);
        for (Dataset dataset : userDatasets) {
            predictionRepository.deleteByDataset(dataset);
            insightRepository.deleteByDataset(dataset);
            analysisResultRepository.deleteByDataset(dataset);
            datasetColumnRepository.deleteByDataset(dataset);
            datasetRepository.delete(dataset);
        }

        // 4. Delete user
        userRepository.delete(user);

        return new ApiResponse(true, "User and all associated records deleted successfully");
    }

    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
    }

    private UserProfileResponse mapToProfileResponse(User user) {
        return UserProfileResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .role(user.getRole())
                .enabled(user.getEnabled())
                .accountNonLocked(user.getAccountNonLocked())
                .emailVerified(user.getEmailVerified())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }

    private UserAdminResponse mapToAdminResponse(User user) {
        return UserAdminResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .role(user.getRole())
                .enabled(user.getEnabled())
                .accountNonLocked(user.getAccountNonLocked())
                .emailVerified(user.getEmailVerified())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }

    @Transactional(readOnly = true)
    public UserDataExportDto exportUserData(String email) {
        User user = getUserByEmail(email);
        ObjectMapper mapper = new ObjectMapper();

        // 1. Account Info
        UserDataExportDto.AccountInfo accountInfo = UserDataExportDto.AccountInfo.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .role(user.getRole() != null ? user.getRole().name() : "USER")
                .emailVerified(Boolean.TRUE.equals(user.getEmailVerified()))
                .createdAt(user.getCreatedAt())
                .build();

        // 2. Datasets
        List<UserDataExportDto.DatasetInfo> datasets = datasetRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(d -> UserDataExportDto.DatasetInfo.builder()
                        .id(d.getId())
                        .originalFilename(d.getOriginalFilename())
                        .filename(d.getFilename())
                        .fileSize(d.getFileSize())
                        .rowCount(d.getRowCount())
                        .columnCount(d.getColumnCount())
                        .createdAt(d.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        // 3. Analysis Results
        List<UserDataExportDto.AnalysisInfo> analysisResults = analysisResultRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(a -> {
                    Object stats = null;
                    Object corr = null;
                    Object trends = null;
                    try {
                        if (a.getSummaryStatsJson() != null) stats = mapper.readValue(a.getSummaryStatsJson(), Object.class);
                        if (a.getCorrelationMatrixJson() != null) corr = mapper.readValue(a.getCorrelationMatrixJson(), Object.class);
                        if (a.getTrendsJson() != null) trends = mapper.readValue(a.getTrendsJson(), Object.class);
                    } catch (Exception ignored) {}

                    return UserDataExportDto.AnalysisInfo.builder()
                            .id(a.getId())
                            .datasetId(a.getDataset() != null ? a.getDataset().getId() : null)
                            .totalRows(a.getTotalRows())
                            .totalColumns(a.getTotalColumns())
                            .missingValuesCount(a.getMissingValuesCount())
                            .duplicateRowsCount(a.getDuplicateRowsCount())
                            .summaryStats(stats)
                            .correlationMatrix(corr)
                            .trends(trends)
                            .createdAt(a.getCreatedAt())
                            .build();
                })
                .collect(Collectors.toList());

        // 4. Insights
        List<UserDataExportDto.InsightInfo> insights = insightRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(i -> {
                    Object findings = null;
                    Object metrics = null;
                    Object anomalies = null;
                    Object risks = null;
                    Object recs = null;
                    try {
                        if (i.getKeyFindingsJson() != null) findings = mapper.readValue(i.getKeyFindingsJson(), Object.class);
                        if (i.getMetricsJson() != null) metrics = mapper.readValue(i.getMetricsJson(), Object.class);
                        if (i.getAnomaliesJson() != null) anomalies = mapper.readValue(i.getAnomaliesJson(), Object.class);
                        if (i.getRiskIndicatorsJson() != null) risks = mapper.readValue(i.getRiskIndicatorsJson(), Object.class);
                        if (i.getRecommendationsJson() != null) recs = mapper.readValue(i.getRecommendationsJson(), Object.class);
                    } catch (Exception ignored) {}

                    return UserDataExportDto.InsightInfo.builder()
                            .id(i.getId())
                            .datasetId(i.getDataset() != null ? i.getDataset().getId() : null)
                            .title(i.getTitle())
                            .summary(i.getSummary())
                            .keyFindings(findings)
                            .metrics(metrics)
                            .anomalies(anomalies)
                            .riskIndicators(risks)
                            .recommendations(recs)
                            .createdAt(i.getCreatedAt())
                            .build();
                })
                .collect(Collectors.toList());

        // 5. Predictions
        List<UserDataExportDto.PredictionInfo> predictions = predictionRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(p -> {
                    Object metrics = null;
                    Object points = null;
                    try {
                        if (p.getMetricsJson() != null) metrics = mapper.readValue(p.getMetricsJson(), Object.class);
                        if (p.getForecastPointsJson() != null) points = mapper.readValue(p.getForecastPointsJson(), Object.class);
                    } catch (Exception ignored) {}

                    return UserDataExportDto.PredictionInfo.builder()
                            .id(p.getId())
                            .datasetId(p.getDataset() != null ? p.getDataset().getId() : null)
                            .targetColumn(p.getTargetColumn())
                            .predictorColumn(p.getPredictorColumn())
                            .modelType(p.getModelType())
                            .metrics(metrics)
                            .forecastPoints(points)
                            .createdAt(p.getCreatedAt())
                            .build();
                })
                .collect(Collectors.toList());

        // 6. Notifications
        List<UserDataExportDto.NotificationInfo> notifications = notificationRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(n -> UserDataExportDto.NotificationInfo.builder()
                        .id(n.getId())
                        .title(n.getTitle())
                        .message(n.getMessage())
                        .category(n.getType())
                        .read(Boolean.TRUE.equals(n.getRead()))
                        .createdAt(n.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        return UserDataExportDto.builder()
                .exportVersion("1.0")
                .exportedAt(LocalDateTime.now())
                .account(accountInfo)
                .datasets(datasets)
                .analysisResults(analysisResults)
                .insights(insights)
                .predictions(predictions)
                .notifications(notifications)
                .build();
    }
}