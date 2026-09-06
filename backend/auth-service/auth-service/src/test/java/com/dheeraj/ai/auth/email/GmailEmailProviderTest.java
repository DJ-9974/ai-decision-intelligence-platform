package com.dheeraj.ai.auth.email;

import com.dheeraj.ai.auth.exception.BadRequestException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpClient.Version;
import java.net.http.HttpHeaders;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.*;

class GmailEmailProviderTest {

    @Test
    @DisplayName("Fails fast when GOOGLE_GMAIL_CLIENT_ID is missing")
    void testMissingClientId_ThrowsBadRequestException() {
        GmailEmailProvider provider = new GmailEmailProvider("", "secret", "refresh", "no-reply@vyqor.com", "VYQOR");
        BadRequestException ex = assertThrows(BadRequestException.class,
                () -> provider.sendEmail("user@example.com", "User", "Subject", "Body", "OTP"));
        assertTrue(ex.getMessage().contains("GOOGLE_GMAIL_CLIENT_ID"), "Expected error mentioning CLIENT_ID");
    }

    @Test
    @DisplayName("Fails fast when GOOGLE_GMAIL_CLIENT_SECRET is missing")
    void testMissingClientSecret_ThrowsBadRequestException() {
        GmailEmailProvider provider = new GmailEmailProvider("client-id", "", "refresh", "no-reply@vyqor.com", "VYQOR");
        BadRequestException ex = assertThrows(BadRequestException.class,
                () -> provider.sendEmail("user@example.com", "User", "Subject", "Body", "OTP"));
        assertTrue(ex.getMessage().contains("GOOGLE_GMAIL_CLIENT_SECRET"), "Expected error mentioning CLIENT_SECRET");
    }

    @Test
    @DisplayName("Fails fast when GOOGLE_GMAIL_REFRESH_TOKEN is missing")
    void testMissingRefreshToken_ThrowsBadRequestException() {
        GmailEmailProvider provider = new GmailEmailProvider("client-id", "secret", "", "no-reply@vyqor.com", "VYQOR");
        BadRequestException ex = assertThrows(BadRequestException.class,
                () -> provider.sendEmail("user@example.com", "User", "Subject", "Body", "OTP"));
        assertTrue(ex.getMessage().contains("GOOGLE_GMAIL_REFRESH_TOKEN"), "Expected error mentioning REFRESH_TOKEN");
    }

    @Test
    @DisplayName("Fails fast when GOOGLE_GMAIL_FROM_EMAIL is missing")
    void testMissingFromEmail_ThrowsBadRequestException() {
        GmailEmailProvider provider = new GmailEmailProvider("client-id", "secret", "refresh", "", "VYQOR");
        BadRequestException ex = assertThrows(BadRequestException.class,
                () -> provider.sendEmail("user@example.com", "User", "Subject", "Body", "OTP"));
        assertTrue(ex.getMessage().contains("GOOGLE_GMAIL_FROM_EMAIL"), "Expected error mentioning FROM_EMAIL");
    }

    @Test
    @DisplayName("Successfully constructs RFC 822 MIME message with UTF-8 characters")
    void testCreateMimeMessage_Utf8Support() throws Exception {
        GmailEmailProvider provider = new GmailEmailProvider("client-id", "secret", "refresh", "no-reply@vyqor.com", "VYQOR");
        String subject = "VYQOR — Verify Your Email 🚀";
        String body = "Your verification OTP is 123456. こんにちは";

        byte[] mimeBytes = provider.createMimeMessage("no-reply@vyqor.com", "VYQOR Admin", "user@domain.org", "Jane Doe", subject, body);
        assertNotNull(mimeBytes);
        assertTrue(mimeBytes.length > 0);

        String mimeString = new String(mimeBytes, StandardCharsets.UTF_8);
        assertTrue(mimeString.contains("no-reply@vyqor.com"));
        assertTrue(mimeString.contains("user@domain.org"));
    }

    @Test
    @DisplayName("Correctly extracts domain from recipient email address")
    void testExtractDomain() {
        GmailEmailProvider provider = new GmailEmailProvider("client-id", "secret", "refresh", "no-reply@vyqor.com", "VYQOR");
        assertEquals("example.com", provider.extractDomain("john.doe@example.com"));
        assertEquals("vyqor.ai", provider.extractDomain("admin@vyqor.ai"));
        assertEquals("unknown", provider.extractDomain("invalid-email"));
        assertEquals("unknown", provider.extractDomain(null));
    }

    @Test
    @DisplayName("Dispatches email via mocked HttpClient and OAuth token flow")
    void testSuccessfulSendEmailWithMockHttpClient() throws Exception {
        HttpClient mockHttpClient = new MockHttpClient(
                "{\"access_token\":\"mock-access-token-12345\",\"expires_in\":3600}", 200,
                "{\"id\":\"msg-12345\"}", 200
        );

        GmailEmailProvider provider = new GmailEmailProvider(
                "mock-client-id", "mock-client-secret", "mock-refresh-token",
                "no-reply@vyqor.com", "VYQOR",
                "https://oauth2.googleapis.com/token",
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                mockHttpClient
        );

        assertDoesNotThrow(() -> provider.sendEmail("user@company.com", "Test User", "VYQOR — Welcome", "Hello World", "Welcome OTP"));
    }

    @Test
    @DisplayName("Handles OAuth token exchange failure cleanly without exposing secrets")
    void testOAuthTokenFailure() {
        HttpClient mockHttpClient = new MockHttpClient(
                "{\"error\":\"invalid_grant\"}", 400,
                "", 200
        );

        GmailEmailProvider provider = new GmailEmailProvider(
                "mock-client-id", "mock-client-secret", "mock-refresh-token",
                "no-reply@vyqor.com", "VYQOR",
                "https://oauth2.googleapis.com/token",
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                mockHttpClient
        );

        BadRequestException ex = assertThrows(BadRequestException.class,
                () -> provider.sendEmail("user@company.com", "Test User", "Test Subject", "Test Body", "Test OTP"));

        assertTrue(ex.getMessage().contains("Failed to obtain OAuth access token"));
        assertFalse(ex.getMessage().contains("mock-client-secret"), "Must not leak client secret in exception");
        assertFalse(ex.getMessage().contains("mock-refresh-token"), "Must not leak refresh token in exception");
    }

    @Test
    @DisplayName("Caches OAuth access token across multiple sendEmail calls")
    void testTokenCaching_ReusesCachedAccessToken() {
        MockHttpClient mockHttpClient = new MockHttpClient(
                "{\"access_token\":\"cached-token-xyz\",\"expires_in\":3600}", 200,
                "{\"id\":\"msg-999\"}", 200
        );

        GmailEmailProvider provider = new GmailEmailProvider(
                "mock-client-id", "mock-client-secret", "mock-refresh-token",
                "no-reply@vyqor.com", "VYQOR",
                "https://oauth2.googleapis.com/token",
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                mockHttpClient
        );

        provider.sendEmail("user1@company.com", "User 1", "Subject 1", "Body 1", "OTP 1");
        provider.sendEmail("user2@company.com", "User 2", "Subject 2", "Body 2", "OTP 2");

        assertEquals(1, mockHttpClient.getTokenRequestCount(), "OAuth token endpoint should be called exactly once due to caching");
        assertEquals(2, mockHttpClient.getSendRequestCount(), "Gmail send endpoint should be called twice");
    }

    // Helper mock HttpClient implementation for unit tests
    private static class MockHttpClient extends HttpClient {
        private final String tokenResponseBody;
        private final int tokenStatus;
        private final String sendResponseBody;
        private final int sendStatus;
        private int tokenRequestCount = 0;
        private int sendRequestCount = 0;

        public MockHttpClient(String tokenResponseBody, int tokenStatus, String sendResponseBody, int sendStatus) {
            this.tokenResponseBody = tokenResponseBody;
            this.tokenStatus = tokenStatus;
            this.sendResponseBody = sendResponseBody;
            this.sendStatus = sendStatus;
        }

        public int getTokenRequestCount() { return tokenRequestCount; }
        public int getSendRequestCount() { return sendRequestCount; }

        @Override
        @SuppressWarnings("unchecked")
        public <T> HttpResponse<T> send(HttpRequest request, HttpResponse.BodyHandler<T> responseBodyHandler) {
            String url = request.uri().toString();
            String responseBody;
            int status;
            if (url.contains("token")) {
                tokenRequestCount++;
                responseBody = tokenResponseBody;
                status = tokenStatus;
            } else {
                sendRequestCount++;
                responseBody = sendResponseBody;
                status = sendStatus;
            }

            return new MockHttpResponse<>(status, (T) responseBody);
        }

        @Override
        public <T> java.util.concurrent.CompletableFuture<HttpResponse<T>> sendAsync(HttpRequest request, HttpResponse.BodyHandler<T> responseBodyHandler) {
            throw new UnsupportedOperationException();
        }

        @Override
        public <T> java.util.concurrent.CompletableFuture<HttpResponse<T>> sendAsync(HttpRequest request, HttpResponse.BodyHandler<T> responseBodyHandler, HttpResponse.PushPromiseHandler<T> pushPromiseHandler) {
            throw new UnsupportedOperationException();
        }

        @Override
        public java.util.Optional<java.net.CookieHandler> cookieHandler() {
            return java.util.Optional.empty();
        }

        @Override
        public java.util.Optional<java.net.Authenticator> authenticator() {
            return java.util.Optional.empty();
        }

        @Override
        public java.util.Optional<Duration> connectTimeout() {
            return java.util.Optional.empty();
        }

        @Override
        public Redirect followRedirects() {
            return Redirect.NEVER;
        }

        @Override
        public java.util.Optional<java.net.ProxySelector> proxy() {
            return java.util.Optional.empty();
        }

        @Override
        public javax.net.ssl.SSLContext sslContext() {
            return null;
        }

        @Override
        public javax.net.ssl.SSLParameters sslParameters() {
            return null;
        }

        @Override
        public java.util.Optional<java.util.concurrent.Executor> executor() {
            return java.util.Optional.empty();
        }

        @Override
        public Version version() {
            return Version.HTTP_1_1;
        }
    }

    private static class MockHttpResponse<T> implements HttpResponse<T> {
        private final int statusCode;
        private final T body;

        public MockHttpResponse(int statusCode, T body) {
            this.statusCode = statusCode;
            this.body = body;
        }

        @Override
        public int statusCode() { return statusCode; }

        @Override
        public HttpRequest request() { return null; }

        @Override
        public java.util.Optional<HttpResponse<T>> previousResponse() { return java.util.Optional.empty(); }

        @Override
        public HttpHeaders headers() { return HttpHeaders.of(Collections.emptyMap(), (k, v) -> true); }

        @Override
        public T body() { return body; }

        @Override
        public java.util.Optional<javax.net.ssl.SSLSession> sslSession() { return java.util.Optional.empty(); }

        @Override
        public URI uri() { return null; }

        @Override
        public Version version() { return Version.HTTP_1_1; }
    }
}
