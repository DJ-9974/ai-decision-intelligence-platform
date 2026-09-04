package com.dheeraj.ai.auth;

import com.dheeraj.ai.auth.dto.*;
import com.dheeraj.ai.auth.entity.EmailVerificationToken;
import com.dheeraj.ai.auth.entity.PasswordResetToken;
import com.dheeraj.ai.auth.entity.Role;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.exception.BadRequestException;
import com.dheeraj.ai.auth.exception.EmailAlreadyExistsException;
import com.dheeraj.ai.auth.exception.ResourceNotFoundException;
import com.dheeraj.ai.auth.exception.UnauthorizedException;
import com.dheeraj.ai.auth.repository.EmailVerificationTokenRepository;
import com.dheeraj.ai.auth.repository.PasswordResetTokenRepository;
import com.dheeraj.ai.auth.repository.RefreshTokenRepository;
import com.dheeraj.ai.auth.repository.UserRepository;
import com.dheeraj.ai.auth.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class AuthIntegrationTest {

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailVerificationTokenRepository emailVerificationTokenRepository;

    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        emailVerificationTokenRepository.deleteAll();
        passwordResetTokenRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        userRepository.findAll().forEach(u -> {
            if (!"kollidheeraj22@gmail.com".equalsIgnoreCase(u.getEmail())) {
                userRepository.delete(u);
            }
        });
    }

    @Test
    void test1_NewRegistration() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        ApiResponse response = userService.register(request);

        assertTrue(response.isSuccess());
        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        assertFalse(user.getEmailVerified());
        assertTrue(emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(user).isPresent());
    }

    @Test
    void test2_VerifiedDuplicateRegistrationRejected() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        RegisterRequest duplicateReq = new RegisterRequest("John", "Doe", "john@example.com", "newpassword123");
        assertThrows(EmailAlreadyExistsException.class, () -> userService.register(duplicateReq));
    }

    @Test
    void test3_UnverifiedReRegistrationResendsOtp() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        EmailVerificationToken initialToken = emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();

        RegisterRequest reRegisterReq = new RegisterRequest("John Updated", "Doe Updated", "john@example.com", "newpassword123");
        ApiResponse response = userService.register(reRegisterReq);

        assertTrue(response.isSuccess());
        assertTrue(response.getMessage().contains("EMAIL_UNVERIFIED_OTP_RESENT"));

        User updatedUser = userRepository.findByEmail("john@example.com").orElseThrow();
        assertEquals("John Updated", updatedUser.getFirstName());

        EmailVerificationToken newToken = emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(updatedUser).orElseThrow();
        assertNotEquals(initialToken.getToken(), newToken.getToken());
    }

    @Test
    void test4_OtpVerification() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        EmailVerificationToken token = emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();

        VerifyEmailRequest verifyReq = new VerifyEmailRequest("john@example.com", token.getToken(), null);
        ApiResponse verifyResp = userService.verifyEmail(verifyReq);
        assertTrue(verifyResp.isSuccess());

        User verifiedUser = userRepository.findByEmail("john@example.com").orElseThrow();
        assertTrue(verifiedUser.getEmailVerified());
    }

    @Test
    void test5_InvalidOtp() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        VerifyEmailRequest verifyReq = new VerifyEmailRequest("john@example.com", "999999", null);
        assertThrows(BadRequestException.class, () -> userService.verifyEmail(verifyReq));
    }

    @Test
    void test6_ExpiredOtp() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        EmailVerificationToken token = emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();
        token.setExpiryDate(LocalDateTime.now().minusMinutes(5));
        emailVerificationTokenRepository.save(token);

        VerifyEmailRequest verifyReq = new VerifyEmailRequest("john@example.com", token.getToken(), null);
        assertThrows(BadRequestException.class, () -> userService.verifyEmail(verifyReq));
    }

    @Test
    void test7_OtpReuseRejected() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        EmailVerificationToken token = emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();

        VerifyEmailRequest verifyReq = new VerifyEmailRequest("john@example.com", token.getToken(), null);
        userService.verifyEmail(verifyReq);

        assertThrows(BadRequestException.class, () -> userService.verifyEmail(verifyReq));
    }

    @Test
    void test8_VerificationResendCooldown() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        ResendVerificationRequest resendReq = new ResendVerificationRequest("john@example.com");
        assertThrows(BadRequestException.class, () -> userService.resendVerification(resendReq));
    }

    @Test
    void test9_UnverifiedLoginBlocked() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        LoginRequest login = new LoginRequest("john@example.com", "password123");
        UnauthorizedException ex = assertThrows(UnauthorizedException.class, () -> userService.login(login));
        assertTrue(ex.getMessage().contains("EMAIL_NOT_VERIFIED"));
    }

    @Test
    void test10_VerifiedLoginSucceeds() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        EmailVerificationToken token = emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();

        VerifyEmailRequest verifyReq = new VerifyEmailRequest("john@example.com", token.getToken(), null);
        userService.verifyEmail(verifyReq);

        LoginRequest login = new LoginRequest("john@example.com", "password123");
        LoginResponse loginResp = userService.login(login);
        assertTrue(loginResp.isSuccess());
        assertNotNull(loginResp.getAccessToken());
    }

    @Test
    void test11_ForgotPasswordRequest() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        ApiResponse response = userService.forgotPassword(forgotReq);
        assertTrue(response.isSuccess());
        assertTrue(response.getMessage().contains("RESET_CODE_SENT"));
    }

    @Test
    void test12_NonexistentEmailReturnsNotFound() {
        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("nonexistent@example.com");
        ResourceNotFoundException ex = assertThrows(ResourceNotFoundException.class, () -> userService.forgotPassword(forgotReq));
        assertTrue(ex.getMessage().contains("EMAIL_NOT_FOUND"));
    }

    @Test
    void test12b_UnverifiedEmailForgotPasswordBlocked() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        BadRequestException ex = assertThrows(BadRequestException.class, () -> userService.forgotPassword(forgotReq));
        assertTrue(ex.getMessage().contains("EMAIL_NOT_VERIFIED"));
    }

    @Test
    void test13_ResetOtpGenerated() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        userService.forgotPassword(forgotReq);

        assertTrue(passwordResetTokenRepository.findTopByUserOrderByExpiryDateDesc(user).isPresent());
    }

    @Test
    void test14_ResetOtpVerification() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        userService.forgotPassword(forgotReq);

        PasswordResetToken token = passwordResetTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();

        VerifyResetOtpRequest verifyReq = new VerifyResetOtpRequest("john@example.com", token.getToken());
        ApiResponse response = userService.verifyResetOtp(verifyReq);
        assertTrue(response.isSuccess());
    }

    @Test
    void test15_InvalidResetOtp() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        userService.forgotPassword(forgotReq);

        VerifyResetOtpRequest verifyReq = new VerifyResetOtpRequest("john@example.com", "000000");
        assertThrows(BadRequestException.class, () -> userService.verifyResetOtp(verifyReq));
    }

    @Test
    void test16_ExpiredResetOtp() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        userService.forgotPassword(forgotReq);

        PasswordResetToken token = passwordResetTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();
        token.setExpiryDate(LocalDateTime.now().minusMinutes(5));
        passwordResetTokenRepository.save(token);

        VerifyResetOtpRequest verifyReq = new VerifyResetOtpRequest("john@example.com", token.getToken());
        assertThrows(BadRequestException.class, () -> userService.verifyResetOtp(verifyReq));
    }

    @Test
    void test17_ResetOtpReuseRejected() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        userService.forgotPassword(forgotReq);

        PasswordResetToken token = passwordResetTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();

        ResetPasswordRequest resetReq = new ResetPasswordRequest("john@example.com", token.getToken(), token.getToken(), "newpassword123");
        userService.resetPassword(resetReq);

        assertThrows(BadRequestException.class, () -> userService.resetPassword(resetReq));
    }

    @Test
    void test18_ResetResendCooldown() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        userService.forgotPassword(forgotReq);

        ResendVerificationRequest resendReq = new ResendVerificationRequest("john@example.com");
        assertThrows(BadRequestException.class, () -> userService.resendResetOtp(resendReq));
    }

    @Test
    void test19_PasswordSuccessfullyChanged() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        userService.forgotPassword(forgotReq);

        PasswordResetToken token = passwordResetTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();

        ResetPasswordRequest resetReq = new ResetPasswordRequest("john@example.com", token.getToken(), token.getToken(), "newpassword123");
        ApiResponse response = userService.resetPassword(resetReq);

        assertTrue(response.isSuccess());
        assertTrue(response.getMessage().contains("PASSWORD_RESET_SUCCESS"));
    }

    @Test
    void test20_OldPasswordRejectedAfterReset() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        EmailVerificationToken verifyToken = emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();
        userService.verifyEmail(new VerifyEmailRequest("john@example.com", verifyToken.getToken(), null));

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        userService.forgotPassword(forgotReq);

        PasswordResetToken token = passwordResetTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();
        userService.resetPassword(new ResetPasswordRequest("john@example.com", token.getToken(), token.getToken(), "newpassword123"));

        LoginRequest oldLogin = new LoginRequest("john@example.com", "password123");
        assertThrows(UnauthorizedException.class, () -> userService.login(oldLogin));
    }

    @Test
    void test21_NewPasswordAcceptedAfterReset() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        EmailVerificationToken verifyToken = emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();
        userService.verifyEmail(new VerifyEmailRequest("john@example.com", verifyToken.getToken(), null));

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        userService.forgotPassword(forgotReq);

        PasswordResetToken token = passwordResetTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();
        userService.resetPassword(new ResetPasswordRequest("john@example.com", token.getToken(), token.getToken(), "newpassword123"));

        LoginRequest newLogin = new LoginRequest("john@example.com", "newpassword123");
        LoginResponse loginResp = userService.login(newLogin);
        assertTrue(loginResp.isSuccess());
    }

    @Test
    void test22_RefreshTokensRevokedAfterReset() {
        RegisterRequest request = new RegisterRequest("John", "Doe", "john@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("john@example.com").orElseThrow();
        EmailVerificationToken verifyToken = emailVerificationTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();
        userService.verifyEmail(new VerifyEmailRequest("john@example.com", verifyToken.getToken(), null));

        LoginResponse loginResp = userService.login(new LoginRequest("john@example.com", "password123"));
        String oldRefreshToken = loginResp.getRefreshToken();

        ForgotPasswordRequest forgotReq = new ForgotPasswordRequest("john@example.com");
        userService.forgotPassword(forgotReq);

        PasswordResetToken token = passwordResetTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();
        userService.resetPassword(new ResetPasswordRequest("john@example.com", token.getToken(), token.getToken(), "newpassword123"));

        RefreshTokenRequest refreshReq = new RefreshTokenRequest(oldRefreshToken);
        assertThrows(UnauthorizedException.class, () -> userService.refreshToken(refreshReq));
    }

    @Test
    void test23_AdminLoginSuccess() {
        if (!userRepository.existsByEmail("kollidheeraj22@gmail.com")) {
            User admin = User.builder()
                    .firstName("System")
                    .lastName("Administrator")
                    .email("kollidheeraj22@gmail.com")
                    .password(passwordEncoder.encode("Admin123!"))
                    .role(Role.ADMIN)
                    .enabled(true)
                    .accountNonLocked(true)
                    .emailVerified(true)
                    .build();
            userRepository.save(admin);
        }

        LoginRequest login = new LoginRequest("kollidheeraj22@gmail.com", "Admin123!");
        LoginResponse response = userService.login(login);
        assertTrue(response.isSuccess());
    }

    @Test
    void test25_AdminCanListVerifiedUsersOnly() {
        RegisterRequest req1 = new RegisterRequest("Verified", "User", "verified@example.com", "password123");
        userService.register(req1);
        User u1 = userRepository.findByEmail("verified@example.com").orElseThrow();
        u1.setEmailVerified(true);
        userRepository.save(u1);

        RegisterRequest req2 = new RegisterRequest("Unverified", "User", "unverified@example.com", "password123");
        userService.register(req2);

        List<UserAdminResponse> allUsers = userService.getAllUsers();
        assertTrue(allUsers.stream().allMatch(UserAdminResponse::getEmailVerified));
        assertTrue(allUsers.stream().anyMatch(u -> u.getEmail().equals("verified@example.com")));
        assertFalse(allUsers.stream().anyMatch(u -> u.getEmail().equals("unverified@example.com")));
    }

    @Test
    void test27_AdminCanDeleteUserAndCleanDependents() {
        RegisterRequest request = new RegisterRequest("Temp", "User", "tempuser@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("tempuser@example.com").orElseThrow();
        ApiResponse deleteResp = userService.deleteUser(user.getId());
        assertTrue(deleteResp.isSuccess());
        assertFalse(userRepository.existsByEmail("tempuser@example.com"));
    }

    @Test
    void test29_PrimaryAdminProtectedFromDeletion() {
        User admin = userRepository.findByEmail("kollidheeraj22@gmail.com").orElseGet(() -> {
            User newAdmin = User.builder()
                    .firstName("System")
                    .lastName("Administrator")
                    .email("kollidheeraj22@gmail.com")
                    .password(passwordEncoder.encode("Admin123!"))
                    .role(Role.ADMIN)
                    .enabled(true)
                    .accountNonLocked(true)
                    .emailVerified(true)
                    .build();
            return userRepository.save(newAdmin);
        });

        assertThrows(BadRequestException.class, () -> userService.deleteUser(admin.getId()));
    }

    @Autowired
    private com.dheeraj.ai.auth.repository.PasswordChangeTokenRepository passwordChangeTokenRepository;

    @Test
    void test30_PasswordChangeRequestWithWrongCurrentPassword() {
        RegisterRequest request = new RegisterRequest("Jane", "Doe", "jane@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("jane@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ChangePasswordRequest changeReq = new ChangePasswordRequest("wrongpassword", "newpassword123", "newpassword123");
        assertThrows(BadRequestException.class, () -> userService.requestPasswordChange("jane@example.com", changeReq));
    }

    @Test
    void test31_PasswordChangeRequestSamePasswordRejected() {
        RegisterRequest request = new RegisterRequest("Jane", "Doe", "jane@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("jane@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ChangePasswordRequest changeReq = new ChangePasswordRequest("password123", "password123", "password123");
        assertThrows(BadRequestException.class, () -> userService.requestPasswordChange("jane@example.com", changeReq));
    }

    @Test
    void test32_PasswordChangeRequestAndVerifySuccess() {
        RegisterRequest request = new RegisterRequest("Jane", "Doe", "jane@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("jane@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ChangePasswordRequest changeReq = new ChangePasswordRequest("password123", "newpassword123", "newpassword123");
        ApiResponse reqResp = userService.requestPasswordChange("jane@example.com", changeReq);
        assertTrue(reqResp.isSuccess());

        com.dheeraj.ai.auth.entity.PasswordChangeToken token = passwordChangeTokenRepository.findTopByUserOrderByExpiryDateDesc(user).orElseThrow();
        assertNotNull(token.getToken());
        assertEquals(6, token.getToken().length());

        VerifyPasswordChangeOtpRequest verifyReq = new VerifyPasswordChangeOtpRequest(token.getToken());
        ApiResponse verifyResp = userService.verifyPasswordChangeOtp("jane@example.com", verifyReq);
        assertTrue(verifyResp.isSuccess());

        // Verify login with new password succeeds and old fails
        LoginRequest newLogin = new LoginRequest("jane@example.com", "newpassword123");
        assertNotNull(userService.login(newLogin));

        LoginRequest oldLogin = new LoginRequest("jane@example.com", "password123");
        assertThrows(UnauthorizedException.class, () -> userService.login(oldLogin));
    }

    @Test
    void test33_PasswordChangeVerifyWithWrongOtpRejected() {
        RegisterRequest request = new RegisterRequest("Jane", "Doe", "jane@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("jane@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ChangePasswordRequest changeReq = new ChangePasswordRequest("password123", "newpassword123", "newpassword123");
        userService.requestPasswordChange("jane@example.com", changeReq);

        VerifyPasswordChangeOtpRequest wrongVerifyReq = new VerifyPasswordChangeOtpRequest("000000");
        assertThrows(BadRequestException.class, () -> userService.verifyPasswordChangeOtp("jane@example.com", wrongVerifyReq));
    }

    @Test
    void test34_PasswordChangeResendCooldownEnforced() {
        RegisterRequest request = new RegisterRequest("Jane", "Doe", "jane@example.com", "password123");
        userService.register(request);

        User user = userRepository.findByEmail("jane@example.com").orElseThrow();
        user.setEmailVerified(true);
        userRepository.save(user);

        ChangePasswordRequest changeReq = new ChangePasswordRequest("password123", "newpassword123", "newpassword123");
        userService.requestPasswordChange("jane@example.com", changeReq);

        assertThrows(BadRequestException.class, () -> userService.resendPasswordChangeOtp("jane@example.com"));
    }
}
