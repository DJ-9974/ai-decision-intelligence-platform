package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.dto.NotificationResponse;
import com.dheeraj.ai.auth.entity.Notification;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.exception.ResourceNotFoundException;
import com.dheeraj.ai.auth.repository.NotificationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    public NotificationServiceImpl(NotificationRepository notificationRepository,
                                  @Autowired(required = false) JavaMailSender mailSender) {
        this.notificationRepository = notificationRepository;
        this.mailSender = mailSender;
    }

    @Override
    @Transactional
    public void sendNotification(User user, String title, String message, String type) {
        log.info("[NOTIFICATION] To User {}: [{}] {}", user.getEmail(), title, message);
        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .type(type)
                .read(false)
                .build();
        notificationRepository.save(notification);
    }

    @Override
    public void sendPasswordResetEmail(User user, String resetOtp) {
        String subject = "Password Reset — VYQOR";
        String body = String.format(
                "VYQOR\n" +
                "Intelligence Behind Every Decision\n\n" +
                "Hello %s,\n\n" +
                "Your 6-digit password reset verification code is:\n\n" +
                "%s\n\n" +
                "This single-use code expires in 10 minutes.\n\n" +
                "If you did not request a password reset, secure your account and ignore this email.\n\n" +
                "Regards,\n" +
                "VYQOR Team",
                user.getFirstName(), resetOtp
        );

        dispatchEmail(user, subject, body, "Password Reset Code");
        sendNotification(user, "Password Reset Requested", "A 6-digit password reset OTP has been generated for your account.", "SECURITY");
    }

    @Override
    public void sendEmailVerification(User user, String verificationToken) {
        sendEmailVerificationOtp(user, verificationToken);
    }

    @Override
    public void sendEmailVerificationOtp(User user, String otp) {
        String subject = "Verify your email — VYQOR";
        String body = String.format(
                "VYQOR\n" +
                "Intelligence Behind Every Decision\n\n" +
                "Hello %s,\n\n" +
                "Your 6-digit email verification code is:\n\n" +
                "%s\n\n" +
                "This code expires in 10 minutes.\n\n" +
                "If you did not request this code, you can safely ignore this email.\n\n" +
                "Regards,\n" +
                "VYQOR Team",
                user.getFirstName(), otp
        );

        dispatchEmail(user, subject, body, "Email Verification OTP");
        sendNotification(user, "Email Verification Required",
                "A 6-digit OTP has been generated for your email address: " + user.getEmail() + ". It is valid for 10 minutes.",
                "SECURITY");
    }

    @Override
    public void sendPasswordChangeOtp(User user, String otp) {
        String subject = "VYQOR — Password Change Verification";
        String body = String.format(
                "VYQOR\n" +
                "Intelligence Behind Every Decision\n\n" +
                "Hello %s,\n\n" +
                "A password change was requested for your account.\n\n" +
                "Your 6-digit verification code is:\n\n" +
                "%s\n\n" +
                "This single-use code expires in 10 minutes.\n\n" +
                "If you did not request this password change, ignore this email and secure your account immediately.\n\n" +
                "Regards,\n" +
                "VYQOR Team",
                user.getFirstName(), otp
        );

        dispatchEmail(user, subject, body, "Password Change Verification OTP");
        sendNotification(user, "Password Change Requested",
                "A 6-digit verification code was generated for your password change request.",
                "SECURITY");
    }

    private void dispatchEmail(User user, String subject, String body, String typeLabel) {
        boolean hasCredentials = mailUsername != null && !mailUsername.isBlank() && mailPassword != null && !mailPassword.isBlank();

        if (mailSender != null && hasCredentials) {
            try {
                if (mailSender instanceof JavaMailSenderImpl mailSenderImpl) {
                    if (mailSenderImpl.getUsername() == null || mailSenderImpl.getUsername().isBlank()) {
                        mailSenderImpl.setUsername(mailUsername);
                    }
                    if (mailSenderImpl.getPassword() == null || mailSenderImpl.getPassword().isBlank()) {
                        mailSenderImpl.setPassword(mailPassword);
                    }
                }

                SimpleMailMessage mailMessage = new SimpleMailMessage();
                mailMessage.setFrom(mailUsername);
                mailMessage.setTo(user.getEmail());
                mailMessage.setSubject(subject);
                mailMessage.setText(body);

                String maskedFrom = mailUsername.contains("@") ? mailUsername.replaceAll("(^.)[^@]*(@.*)", "$1***$2") : "***";
                log.info("[SMTP DISPATCH] Sending {} from {} to {}", typeLabel, maskedFrom, user.getEmail());

                mailSender.send(mailMessage);
                log.info("[SMTP SUCCESS] {} successfully delivered to {}", typeLabel, user.getEmail());
            } catch (Exception e) {
                log.error("[SMTP ERROR] Failed to send {} via SMTP to {}: {}", typeLabel, user.getEmail(), e.getMessage());
            }
        } else {
            log.info("[DEV/TEST] MailSender disabled or credentials missing (MAIL_USERNAME/MAIL_PASSWORD empty). {} generated for {}", typeLabel, user.getEmail());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponse> getUserNotifications(User user) {
        return notificationRepository.findByUserOrderByCreatedAtDesc(user)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void markAsRead(Long notificationId, User user) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!notification.getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Notification not found");
        }
        notification.setRead(true);
        notificationRepository.save(notification);
    }

    private NotificationResponse mapToResponse(Notification notification) {
        return NotificationResponse.builder()
                .id(notification.getId())
                .title(notification.getTitle())
                .message(notification.getMessage())
                .type(notification.getType())
                .read(notification.getRead())
                .createdAt(notification.getCreatedAt())
                .build();
    }
}
