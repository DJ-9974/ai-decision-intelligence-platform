package com.dheeraj.ai.auth.config;

import com.dheeraj.ai.auth.entity.Role;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email:admin@vyqor.com}")
    private String adminEmail;

    @Value("${app.admin.password:Admin123!}")
    private String adminPassword;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        String legacyEmail = "admin@platform.com";

        // Migrate legacy admin if present and different
        if (!adminEmail.equalsIgnoreCase(legacyEmail)) {
            userRepository.findByEmail(legacyEmail).ifPresent(oldAdmin -> {
                if (!userRepository.existsByEmail(adminEmail)) {
                    oldAdmin.setEmail(adminEmail);
                    userRepository.save(oldAdmin);
                    log.info("Migrated legacy admin account to {}", adminEmail);
                } else {
                    userRepository.delete(oldAdmin);
                }
            });
        }

        // Ensure default ADMIN account exists and has ADMIN role
        if (!userRepository.existsByEmail(adminEmail)) {
            User admin = User.builder()
                    .firstName("System")
                    .lastName("Administrator")
                    .email(adminEmail)
                    .password(passwordEncoder.encode(adminPassword))
                    .role(Role.ADMIN)
                    .enabled(true)
                    .accountNonLocked(true)
                    .emailVerified(true)
                    .build();
            userRepository.save(admin);
            log.info("Initialized default ADMIN account: {}", adminEmail);
        } else {
            userRepository.findByEmail(adminEmail).ifPresent(admin -> {
                admin.setRole(Role.ADMIN);
                admin.setEnabled(true);
                admin.setAccountNonLocked(true);
                admin.setEmailVerified(true);
                userRepository.save(admin);
                log.info("Verified default ADMIN account: {}", adminEmail);
            });
        }
    }
}
