package com.dheeraj.ai.auth.email;

import lombok.extern.slf4j.Slf4j;

@Slf4j
public class LogEmailProvider implements EmailProvider {
    @Override
    public void sendEmail(String toEmail, String recipientName, String subject, String body, String typeLabel) {
        log.info("[DEV/TEST LOG EMAIL PROVIDER] Dispatched {} to {} ({}) | Subject: '{}'", typeLabel, toEmail, recipientName, subject);
    }
}
