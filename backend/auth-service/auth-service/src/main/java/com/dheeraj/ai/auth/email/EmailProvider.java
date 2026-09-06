package com.dheeraj.ai.auth.email;

public interface EmailProvider {
    void sendEmail(String toEmail, String recipientName, String subject, String body, String typeLabel);
}
