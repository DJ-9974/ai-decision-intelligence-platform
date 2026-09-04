package com.dheeraj.ai.auth;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.io.File;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;

@SpringBootApplication
public class AuthServiceApplication {

    public static void main(String[] args) {
        loadEnvironmentVariables();
        SpringApplication.run(AuthServiceApplication.class, args);
    }

    public static void loadEnvironmentVariables() {
        List<File> candidateFiles = new ArrayList<>();
        candidateFiles.add(new File(".env"));
        candidateFiles.add(new File("../.env"));
        candidateFiles.add(new File("../../.env"));
        candidateFiles.add(new File(System.getProperty("user.dir"), ".env"));
        candidateFiles.add(new File(System.getProperty("user.dir"), "../../.env"));

        boolean envLoaded = false;
        for (File envFile : candidateFiles) {
            if (envFile.exists() && envFile.isFile()) {
                try {
                    List<String> lines = Files.readAllLines(envFile.toPath());
                    for (String line : lines) {
                        line = line.trim();
                        if (line.isEmpty() || line.startsWith("#")) continue;
                        int eqIdx = line.indexOf('=');
                        if (eqIdx > 0) {
                            String key = line.substring(0, eqIdx).trim();
                            String value = line.substring(eqIdx + 1).trim();
                            if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
                                value = value.substring(1, value.length() - 1);
                            }
                            if (!value.isEmpty()) {
                                System.setProperty(key, value);
                            }
                        }
                    }
                    envLoaded = true;
                } catch (Exception e) {
                    System.err.println("Failed to parse env file " + envFile.getAbsolutePath() + ": " + e.getMessage());
                }
            }
        }

        String mailUser = System.getProperty("MAIL_USERNAME");
        if (mailUser == null || mailUser.isEmpty()) {
            mailUser = System.getenv("MAIL_USERNAME");
        }
        if (mailUser != null && !mailUser.isEmpty()) {
            System.setProperty("spring.mail.username", mailUser);
            System.setProperty("MAIL_USERNAME", mailUser);
        }

        String mailPass = System.getProperty("MAIL_PASSWORD");
        if (mailPass == null || mailPass.isEmpty()) {
            mailPass = System.getenv("MAIL_PASSWORD");
        }
        if (mailPass != null && !mailPass.isEmpty()) {
            System.setProperty("spring.mail.password", mailPass);
            System.setProperty("MAIL_PASSWORD", mailPass);
        }

        if (mailUser != null && !mailUser.isEmpty()) {
            String maskedUser = mailUser.contains("@") ? mailUser.replaceAll("(^.)[^@]*(@.*)", "$1***$2") : "***";
            System.out.println("[MAIL CONFIG] Loaded SMTP Username: " + maskedUser + " | Password configured: " + (mailPass != null && !mailPass.isEmpty()));
        } else {
            System.out.println("[MAIL CONFIG] MAIL_USERNAME not set in environment or .env file (envFileFound=" + envLoaded + ").");
        }
    }
}
