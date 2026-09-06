package com.dheeraj.ai.auth.email;

import com.dheeraj.ai.auth.exception.BadRequestException;
import lombok.extern.slf4j.Slf4j;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Slf4j
public class HttpEmailProvider implements EmailProvider {

    private final String apiKey;
    private final String fromEmail;
    private final String fromName;
    private final String apiUrl;
    private final HttpClient httpClient;

    public HttpEmailProvider(String apiKey, String fromEmail, String fromName, String apiUrl) {
        this.apiKey = apiKey;
        this.fromEmail = fromEmail != null && !fromEmail.isBlank() ? fromEmail : "no-reply@vyqor.com";
        this.fromName = fromName != null && !fromName.isBlank() ? fromName : "VYQOR";
        this.apiUrl = apiUrl != null && !apiUrl.isBlank() ? apiUrl : "https://api.resend.com/emails";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    @Override
    public void sendEmail(String toEmail, String recipientName, String subject, String body, String typeLabel) {
        if (apiKey == null || apiKey.isBlank() || apiKey.equalsIgnoreCase("mock-key") || apiKey.equalsIgnoreCase("your_api_key_here")) {
            throw new BadRequestException("HTTPS Email Provider is improperly configured. MAIL_API_KEY is required for production email delivery.");
        }

        try {
            String jsonPayload = String.format(
                "{\"from\":\"%s <%s>\",\"to\":[\"%s\"],\"subject\":%s,\"text\":%s}",
                escapeJson(fromName),
                escapeJson(fromEmail),
                escapeJson(toEmail),
                toJsonString(subject),
                toJsonString(body)
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(jsonPayload))
                    .build();

            log.info("[HTTP API DISPATCH] Sending {} via HTTPS API to {}", typeLabel, toEmail);
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("[HTTP API SUCCESS] {} delivered to {} (Status: {})", typeLabel, toEmail, response.statusCode());
            } else {
                log.error("[HTTP API ERROR] Failed to send {} to {}: Status {} - {}", typeLabel, toEmail, response.statusCode(), response.body());
                throw new BadRequestException("Failed to send email via HTTPS API (Status " + response.statusCode() + ")");
            }
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            log.error("[HTTP API EXCEPTION] Exception during HTTP email dispatch to {}: {}", toEmail, e.getMessage());
            throw new BadRequestException("Failed to send email via HTTPS API: " + e.getMessage());
        }
    }

    private String escapeJson(String input) {
        if (input == null) return "";
        return input.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private String toJsonString(String input) {
        if (input == null) return "\"\"";
        return "\"" + input.replace("\\", "\\\\")
                           .replace("\"", "\\\"")
                           .replace("\n", "\\n")
                           .replace("\r", "\\r")
                           .replace("\t", "\\t") + "\"";
    }
}
