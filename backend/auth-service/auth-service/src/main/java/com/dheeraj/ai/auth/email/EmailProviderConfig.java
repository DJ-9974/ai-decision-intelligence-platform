package com.dheeraj.ai.auth.email;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;

@Slf4j
@Configuration
public class EmailProviderConfig {

    @Value("${app.mail.provider:log}")
    private String mailProvider;

    @Value("${app.mail.api-key:}")
    private String mailApiKey;

    @Value("${app.mail.from-email:no-reply@vyqor.com}")
    private String mailFromEmail;

    @Value("${app.mail.from-name:VYQOR}")
    private String mailFromName;

    @Value("${app.mail.api-url:https://api.resend.com/emails}")
    private String mailApiUrl;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${app.mail.gmail.client-id:}")
    private String gmailClientId;

    @Value("${app.mail.gmail.client-secret:}")
    private String gmailClientSecret;

    @Value("${app.mail.gmail.refresh-token:}")
    private String gmailRefreshToken;

    @Value("${app.mail.gmail.from-email:}")
    private String gmailFromEmail;

    @Bean
    public EmailProvider emailProvider(@Autowired(required = false) JavaMailSender javaMailSender) {
        String provider = mailProvider != null ? mailProvider.trim().toLowerCase() : "log";
        log.info("[EMAIL CONFIG] Active Email Provider strategy: '{}'", provider);

        switch (provider) {
            case "gmail":
            case "google":
                String effectiveFrom = (gmailFromEmail != null && !gmailFromEmail.isBlank())
                        ? gmailFromEmail : mailFromEmail;
                return new GmailEmailProvider(gmailClientId, gmailClientSecret, gmailRefreshToken, effectiveFrom, mailFromName);
            case "api":
            case "http":
            case "resend":
                return new HttpEmailProvider(mailApiKey, mailFromEmail, mailFromName, mailApiUrl);
            case "smtp":
                return new SmtpEmailProvider(javaMailSender, mailUsername, mailPassword);
            case "log":
            default:
                log.warn("[EMAIL CONFIG] Using LOG email provider (Development/Test Mode Only).");
                return new LogEmailProvider();
        }
    }
}
