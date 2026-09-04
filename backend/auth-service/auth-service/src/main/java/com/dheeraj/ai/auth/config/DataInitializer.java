package com.dheeraj.ai.auth.config;

import com.dheeraj.ai.auth.entity.Role;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        String adminEmail = "kollidheeraj22@gmail.com";
        String oldAdminEmail = "admin@platform.com";

        // Handle legacy admin account if present
        userRepository.findByEmail(oldAdminEmail).ifPresent(oldAdmin -> {
            if (!userRepository.existsByEmail(adminEmail)) {
                oldAdmin.setEmail(adminEmail);
                userRepository.save(oldAdmin);
                log.info("Migrated legacy admin email from {} to {}", oldAdminEmail, adminEmail);
            } else {
                userRepository.delete(oldAdmin);
            }
        });

        // Ensure kollidheeraj22@gmail.com exists as default ADMIN
        if (!userRepository.existsByEmail(adminEmail)) {
            User admin = User.builder()
                    .firstName("System")
                    .lastName("Administrator")
                    .email(adminEmail)
                    .password(passwordEncoder.encode("Admin123!"))
                    .role(Role.ADMIN)
                    .enabled(true)
                    .accountNonLocked(true)
                    .emailVerified(true)
                    .build();
            userRepository.save(admin);
            log.info("Initialized default ADMIN account: {} / Admin123!", adminEmail);
        } else {
            userRepository.findByEmail(adminEmail).ifPresent(admin -> {
                admin.setRole(Role.ADMIN);
                admin.setEnabled(true);
                admin.setAccountNonLocked(true);
                admin.setEmailVerified(true);
                admin.setPassword(passwordEncoder.encode("Admin123!"));
                userRepository.save(admin);
                log.info("Verified default ADMIN account: {}", adminEmail);
            });
        }
    }
}
