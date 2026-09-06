package com.dheeraj.ai.auth.email;

import com.dheeraj.ai.auth.exception.BadRequestException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

@Slf4j
public class SmtpEmailProvider implements EmailProvider {

    private final JavaMailSender mailSender;
    private final String fromEmail;
    private final String mailPassword;

    public SmtpEmailProvider(JavaMailSender mailSender, String fromEmail, String mailPassword) {
        this.mailSender = mailSender;
        this.fromEmail = fromEmail;
        this.mailPassword = mailPassword;
    }

    @Override
    public void sendEmail(String toEmail, String recipientName, String subject, String body, String typeLabel) {
        if (mailSender == null || fromEmail == null || fromEmail.isBlank() || mailPassword == null || mailPassword.isBlank()) {
            throw new BadRequestException("SMTP Email Provider is improperly configured. MAIL_USERNAME and MAIL_PASSWORD are required for production SMTP email delivery.");
        }

        try {
            if (mailSender instanceof JavaMailSenderImpl mailSenderImpl) {
                if (mailSenderImpl.getUsername() == null || mailSenderImpl.getUsername().isBlank()) {
                    mailSenderImpl.setUsername(fromEmail);
                }
                if (mailSenderImpl.getPassword() == null || mailSenderImpl.getPassword().isBlank()) {
                    mailSenderImpl.setPassword(mailPassword);
                }
            }

            SimpleMailMessage mailMessage = new SimpleMailMessage();
            mailMessage.setFrom(fromEmail);
            mailMessage.setTo(toEmail);
            mailMessage.setSubject(subject);
            mailMessage.setText(body);

            String maskedFrom = fromEmail.contains("@") ? fromEmail.replaceAll("(^.)[^@]*(@.*)", "$1***$2") : "***";
            log.info("[SMTP DISPATCH] Sending {} from {} to {}", typeLabel, maskedFrom, toEmail);

            mailSender.send(mailMessage);
            log.info("[SMTP SUCCESS] {} delivered to {}", typeLabel, toEmail);
        } catch (Exception e) {
            log.error("[SMTP ERROR] Failed to send {} via SMTP to {}: {}", typeLabel, toEmail, e.getMessage());
            throw new BadRequestException("Failed to deliver email via SMTP: " + e.getMessage());
        }
    }
}
