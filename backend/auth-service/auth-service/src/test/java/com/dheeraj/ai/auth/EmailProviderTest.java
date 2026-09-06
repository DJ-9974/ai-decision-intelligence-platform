package com.dheeraj.ai.auth;

import com.dheeraj.ai.auth.email.EmailProvider;
import com.dheeraj.ai.auth.email.HttpEmailProvider;
import com.dheeraj.ai.auth.email.LogEmailProvider;
import com.dheeraj.ai.auth.email.SmtpEmailProvider;
import com.dheeraj.ai.auth.exception.BadRequestException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class EmailProviderTest {

    @Test
    @DisplayName("LogEmailProvider dispatches safely without throwing exceptions in log mode")
    void testLogEmailProvider() {
        EmailProvider provider = new LogEmailProvider();
        assertDoesNotThrow(() -> provider.sendEmail("user@example.com", "Test User", "Test Subject", "Test Body", "Test OTP"));
    }

    @Test
    @DisplayName("HttpEmailProvider fails fast with BadRequestException when MAIL_API_KEY is missing or invalid")
    void testHttpEmailProviderFailFast() {
        EmailProvider providerMissingKey = new HttpEmailProvider("", "no-reply@vyqor.com", "VYQOR", "https://api.resend.com/emails");
        assertThrows(BadRequestException.class, () -> providerMissingKey.sendEmail("user@example.com", "Test User", "Test Subject", "Test Body", "Test OTP"));

        EmailProvider providerMockKey = new HttpEmailProvider("mock-key", "no-reply@vyqor.com", "VYQOR", "https://api.resend.com/emails");
        assertThrows(BadRequestException.class, () -> providerMockKey.sendEmail("user@example.com", "Test User", "Test Subject", "Test Body", "Test OTP"));
    }

    @Test
    @DisplayName("SmtpEmailProvider fails fast with BadRequestException when SMTP credentials are missing")
    void testSmtpEmailProviderFailFast() {
        EmailProvider providerMissingCreds = new SmtpEmailProvider(null, "", "");
        assertThrows(BadRequestException.class, () -> providerMissingCreds.sendEmail("user@example.com", "Test User", "Test Subject", "Test Body", "Test OTP"));
    }
}
