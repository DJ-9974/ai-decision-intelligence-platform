package com.dheeraj.ai.auth.service;

import com.dheeraj.ai.auth.dto.ApiResponse;
import com.dheeraj.ai.auth.dto.LoginRequest;
import com.dheeraj.ai.auth.dto.LoginResponse;
import com.dheeraj.ai.auth.dto.RegisterRequest;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.exception.EmailAlreadyExistsException;
import com.dheeraj.ai.auth.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // Register User
    public ApiResponse register(RegisterRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyExistsException("Email already exists");
        }

        User user = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .build();

        userRepository.save(user);

        return new ApiResponse(
                true,
                "User registered successfully"
        );
    }

    // Login User
    public LoginResponse login(LoginRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() ->
                        new RuntimeException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid email or password");
        }

        return new LoginResponse(
                true,
                "Login successful"
        );
    }
}