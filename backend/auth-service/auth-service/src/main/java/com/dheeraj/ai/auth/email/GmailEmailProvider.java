package com.dheeraj.ai.auth.email;

import com.dheeraj.ai.auth.exception.BadRequestException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.Message;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;

import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;
import java.util.Properties;

@Slf4j
public class GmailEmailProvider implements EmailProvider {

    private static final String DEFAULT_TOKEN_URL = "https://oauth2.googleapis.com/token";
    private static final String DEFAULT_GMAIL_API_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

    private final String clientId;
    private final String clientSecret;
    private final String refreshToken;
    private final String fromEmail;
    private final String fromName;
    private final String tokenUrl;
    private final String gmailApiUrl;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    private String cachedAccessToken;
    private long accessTokenExpiryEpochMs;

    public GmailEmailProvider(String clientId, String clientSecret, String refreshToken, String fromEmail, String fromName) {
        this(clientId, clientSecret, refreshToken, fromEmail, fromName, DEFAULT_TOKEN_URL, DEFAULT_GMAIL_API_URL, null);
    }

    public GmailEmailProvider(String clientId, String clientSecret, String refreshToken, String fromEmail, String fromName,
                              String tokenUrl, String gmailApiUrl, HttpClient httpClient) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.refreshToken = refreshToken;
        this.fromEmail = fromEmail;
        this.fromName = fromName != null && !fromName.isBlank() ? fromName : "VYQOR";
        this.tokenUrl = tokenUrl != null && !tokenUrl.isBlank() ? tokenUrl : DEFAULT_TOKEN_URL;
        this.gmailApiUrl = gmailApiUrl != null && !gmailApiUrl.isBlank() ? gmailApiUrl : DEFAULT_GMAIL_API_URL;
        this.httpClient = httpClient != null ? httpClient : HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public void sendEmail(String toEmail, String recipientName, String subject, String body, String typeLabel) {
        validateConfiguration();

        String domain = extractDomain(toEmail);
        try {
            String accessToken = getOrRefreshAccessToken();

            byte[] mimeBytes = createMimeMessage(fromEmail, fromName, toEmail, recipientName, subject, body);
            String encodedRaw = Base64.getUrlEncoder().encodeToString(mimeBytes);

            String jsonPayload = objectMapper.writeValueAsString(Map.of("raw", encodedRaw));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(gmailApiUrl))
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(jsonPayload))
                    .build();

            log.info("[GMAIL API DISPATCH] Sending {} via Gmail API to domain '{}'", typeLabel, domain);
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("[GMAIL API SUCCESS] {} delivered to domain '{}' (Status {})", typeLabel, domain, response.statusCode());
            } else {
                log.error("[GMAIL API ERROR] Failed to send {} to domain '{}': Status {}", typeLabel, domain, response.statusCode());
                throw new BadRequestException("Failed to send email via Gmail API (Status " + response.statusCode() + ")");
            }
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            log.error("[GMAIL API EXCEPTION] Exception during Gmail API email dispatch to domain '{}': {}", domain, e.getMessage());
            throw new BadRequestException("Failed to send email via Gmail API: " + e.getMessage());
        }
    }

    private void validateConfiguration() {
        if (clientId == null || clientId.isBlank()) {
            throw new BadRequestException("Gmail API Email Provider is improperly configured. GOOGLE_GMAIL_CLIENT_ID is required.");
        }
        if (clientSecret == null || clientSecret.isBlank()) {
            throw new BadRequestException("Gmail API Email Provider is improperly configured. GOOGLE_GMAIL_CLIENT_SECRET is required.");
        }
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new BadRequestException("Gmail API Email Provider is improperly configured. GOOGLE_GMAIL_REFRESH_TOKEN is required.");
        }
        if (fromEmail == null || fromEmail.isBlank()) {
            throw new BadRequestException("Gmail API Email Provider is improperly configured. GOOGLE_GMAIL_FROM_EMAIL is required.");
        }
    }

    private synchronized String getOrRefreshAccessToken() {
        if (cachedAccessToken != null && System.currentTimeMillis() < accessTokenExpiryEpochMs - 60000) {
            return cachedAccessToken;
        }

        try {
            String formBody = String.format(
                    "client_id=%s&client_secret=%s&refresh_token=%s&grant_type=refresh_token",
                    urlEncode(clientId),
                    urlEncode(clientSecret),
                    urlEncode(refreshToken)
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(tokenUrl))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .timeout(Duration.ofSeconds(10))
                    .POST(HttpRequest.BodyPublishers.ofString(formBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode jsonNode = objectMapper.readTree(response.body());
                if (jsonNode.has("access_token")) {
                    String accessToken = jsonNode.get("access_token").asText();
                    int expiresInSeconds = jsonNode.has("expires_in") ? jsonNode.get("expires_in").asInt() : 3600;
                    this.cachedAccessToken = accessToken;
                    this.accessTokenExpiryEpochMs = System.currentTimeMillis() + (expiresInSeconds * 1000L);
                    return accessToken;
                } else {
                    log.error("[GMAIL OAUTH ERROR] OAuth token response missing access_token field (Status {})", response.statusCode());
                    throw new BadRequestException("Failed to obtain OAuth access token for Gmail API delivery");
                }
            } else {
                log.error("[GMAIL OAUTH ERROR] OAuth token exchange failed with status {}", response.statusCode());
                throw new BadRequestException("Failed to obtain OAuth access token for Gmail API delivery (Status " + response.statusCode() + ")");
            }
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            log.error("[GMAIL OAUTH EXCEPTION] Exception during OAuth token exchange: {}", e.getMessage());
            throw new BadRequestException("Failed to obtain OAuth access token for Gmail API delivery");
        }
    }

    public byte[] createMimeMessage(String fromEmail, String fromName, String toEmail, String recipientName, String subject, String body) throws Exception {
        Properties props = new Properties();
        Session session = Session.getInstance(props, null);
        MimeMessage message = new MimeMessage(session);

        String effectiveFromName = (fromName != null && !fromName.isBlank()) ? fromName : "VYQOR";
        message.setFrom(new InternetAddress(fromEmail, effectiveFromName, "UTF-8"));

        if (recipientName != null && !recipientName.isBlank()) {
            message.setRecipient(Message.RecipientType.TO, new InternetAddress(toEmail, recipientName, "UTF-8"));
        } else {
            message.setRecipient(Message.RecipientType.TO, new InternetAddress(toEmail));
        }

        message.setSubject(subject, "UTF-8");
        message.setText(body, "UTF-8");

        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        message.writeTo(buffer);
        return buffer.toByteArray();
    }

    public String extractDomain(String email) {
        if (email == null || !email.contains("@")) {
            return "unknown";
        }
        return email.substring(email.indexOf("@") + 1);
    }

    private String urlEncode(String value) {
        if (value == null) return "";
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
