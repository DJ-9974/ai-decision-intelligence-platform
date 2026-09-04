package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.dto.NotificationResponse;
import com.dheeraj.ai.auth.entity.User;

import java.util.List;

public interface NotificationService {
    void sendNotification(User user, String title, String message, String type);
    void sendPasswordResetEmail(User user, String resetToken);
    void sendEmailVerification(User user, String verificationToken);
    void sendEmailVerificationOtp(User user, String otp);
    void sendPasswordChangeOtp(User user, String otp);
    List<NotificationResponse> getUserNotifications(User user);
    void markAsRead(Long notificationId, User user);
}
