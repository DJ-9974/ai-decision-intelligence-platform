package com.dheeraj.ai.auth.security;

import com.dheeraj.ai.auth.entity.Role;
import com.dheeraj.ai.auth.entity.User;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final long EXPIRATION = 3600000L; // 1 hour

    private String createBase64Secret(int byteLength) {
        byte[] bytes = new byte[byteLength];
        for (int i = 0; i < byteLength; i++) {
            bytes[i] = (byte) (i + 1);
        }
        return Base64.getEncoder().encodeToString(bytes);
    }

    @Test
    @DisplayName("Should succeed initialization with valid 32-byte (256-bit) Base64 secret")
    void testValid32ByteSecret_InitializationSuccess() {
        String secret32 = createBase64Secret(32); // exactly 32 bytes
        JwtService jwtService = new JwtService(secret32, EXPIRATION);
        assertNotNull(jwtService);
    }

    @Test
    @DisplayName("Should succeed initialization with valid longer (56-byte / 448-bit) Base64 secret")
    void testValidLongerSecret_InitializationSuccess() {
        String secret56 = "VGhpc0lzTXlTdXBlclNlY3JldEtleUZvckpXVFRva2VuR2VuZXJhdGlvbjIwMjYxMjM0NTY3ODkw";
        JwtService jwtService = new JwtService(secret56, EXPIRATION);
        assertNotNull(jwtService);
    }

    @Test
    @DisplayName("Should fail startup validation when JWT_SECRET is null")
    void testNullSecret_ThrowsIllegalStateException() {
        IllegalStateException ex = assertThrows(
                IllegalStateException.class,
                () -> new JwtService(null, EXPIRATION)
        );
        assertTrue(ex.getMessage().contains("missing or blank"),
                "Expected error message to mention missing or blank secret, got: " + ex.getMessage());
    }

    @Test
    @DisplayName("Should fail startup validation when JWT_SECRET is blank")
    void testBlankSecret_ThrowsIllegalStateException() {
        IllegalStateException ex = assertThrows(
                IllegalStateException.class,
                () -> new JwtService("   ", EXPIRATION)
        );
        assertTrue(ex.getMessage().contains("missing or blank"),
                "Expected error message to mention missing or blank secret, got: " + ex.getMessage());
    }

    @Test
    @DisplayName("Should fail startup validation when JWT_SECRET produces key shorter than 256 bits (e.g. 192 bits / 24 bytes)")
    void testShortSecret192Bits_ThrowsIllegalStateException() {
        String secret24 = createBase64Secret(24); // 24 bytes = 192 bits
        IllegalStateException ex = assertThrows(
                IllegalStateException.class,
                () -> new JwtService(secret24, EXPIRATION)
        );
        assertTrue(ex.getMessage().contains("at least 256 bits (32 bytes)"),
                "Expected error message to state requirement of at least 256 bits, got: " + ex.getMessage());
        assertTrue(ex.getMessage().contains("192 bits (24 bytes)"),
                "Expected error message to state actual key size, got: " + ex.getMessage());
    }

    @Test
    @DisplayName("Should fail startup validation when JWT_SECRET is not valid Base64")
    void testInvalidBase64Secret_ThrowsIllegalStateException() {
        IllegalStateException ex = assertThrows(
                IllegalStateException.class,
                () -> new JwtService("this-is-not-valid-base64-!!!", EXPIRATION)
        );
        assertNotNull(ex.getMessage());
    }

    @Test
    @DisplayName("Should generate valid JWT token with valid secret")
    void testTokenGeneration_Success() {
        String secret32 = createBase64Secret(32);
        JwtService jwtService = new JwtService(secret32, EXPIRATION);

        String username = "user@vyqor.com";
        String token = jwtService.generateToken(username);

        assertNotNull(token);
        assertFalse(token.trim().isEmpty());
    }

    @Test
    @DisplayName("Should validate token successfully for matching username")
    void testTokenValidation_ValidUsername() {
        String secret32 = createBase64Secret(32);
        JwtService jwtService = new JwtService(secret32, EXPIRATION);

        User user = new User();
        user.setEmail("testuser@vyqor.com");
        user.setRole(Role.USER);

        String token = jwtService.generateToken(user);
        assertTrue(jwtService.isTokenValid(token, "testuser@vyqor.com"));
        assertEquals("testuser@vyqor.com", jwtService.extractUsername(token));
        assertEquals("USER", jwtService.extractRole(token));
    }

    @Test
    @DisplayName("Should return false when validating token against wrong username")
    void testTokenValidation_InvalidUsername() {
        String secret32 = createBase64Secret(32);
        JwtService jwtService = new JwtService(secret32, EXPIRATION);

        String token = jwtService.generateToken("user1@vyqor.com");
        assertFalse(jwtService.isTokenValid(token, "user2@vyqor.com"));
    }
}
