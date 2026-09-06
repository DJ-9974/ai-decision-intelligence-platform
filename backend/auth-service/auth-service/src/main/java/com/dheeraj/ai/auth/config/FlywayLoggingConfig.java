package com.dheeraj.ai.auth.config;

import lombok.extern.slf4j.Slf4j;
import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.flyway.autoconfigure.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Slf4j
@Configuration
public class FlywayLoggingConfig {

    @Value("${spring.flyway.enabled:true}")
    private boolean enabled;

    @Value("${spring.flyway.locations:classpath:db/migration}")
    private String locations;

    @Bean
    public FlywayMigrationStrategy flywayMigrationStrategy() {
        return (Flyway flyway) -> {
            log.info("[FLYWAY] enabled={}", enabled);
            log.info("[FLYWAY] locations={}", locations);
            log.info("[FLYWAY] migration initialization started...");

            var result = flyway.migrate();

            log.info("[FLYWAY] migration initialization completed. Migrations executed: {}, target schema version: {}",
                    result.migrationsExecuted, result.targetSchemaVersion);
        };
    }
}
