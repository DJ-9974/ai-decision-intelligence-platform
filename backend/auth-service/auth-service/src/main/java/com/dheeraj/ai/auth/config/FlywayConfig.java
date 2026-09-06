package com.dheeraj.ai.auth.config;

import lombok.extern.slf4j.Slf4j;
import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;

@Slf4j
@Configuration
public class FlywayConfig {

    @Value("${spring.flyway.enabled:true}")
    private boolean enabled;

    @Value("${spring.flyway.baseline-on-migrate:true}")
    private boolean baselineOnMigrate;

    @Value("${spring.flyway.baseline-version:0}")
    private String baselineVersion;

    @Value("${spring.flyway.out-of-order:true}")
    private boolean outOfOrder;

    @Value("${spring.flyway.locations:classpath:db/migration}")
    private String locations;

    @Bean(initMethod = "migrate")
    public Flyway flyway(DataSource dataSource) {
        if (!enabled) {
            log.info("[FLYWAY] Flyway migrations disabled via spring.flyway.enabled=false");
            return null;
        }
        log.info("[FLYWAY] Explicitly configuring Flyway migration runner (baselineOnMigrate={}, baselineVersion={}, locations={})",
                baselineOnMigrate, baselineVersion, locations);

        Flyway flyway = Flyway.configure()
                .dataSource(dataSource)
                .baselineOnMigrate(baselineOnMigrate)
                .baselineVersion(baselineVersion)
                .outOfOrder(outOfOrder)
                .locations(locations.split(","))
                .load();

        return flyway;
    }
}
