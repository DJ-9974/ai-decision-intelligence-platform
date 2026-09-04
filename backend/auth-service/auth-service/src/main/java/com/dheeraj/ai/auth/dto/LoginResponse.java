package com.dheeraj.ai.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class LoginResponse {

    private boolean success;

    private String message;

    private String accessToken;

    private String refreshToken;

    private long expiresIn;

}