package com.dheeraj.ai.auth.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VerifyEmailRequest {

    private String email;
    private String otp;
    private String token; // Optional alias for OTP
}
