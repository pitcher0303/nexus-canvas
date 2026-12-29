package com.nexus.canvas.was.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.flyway.autoconfigure.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/// 로컬 개발용: `nexus.local.reset-db: true`이면 기동할 때마다 DB를 비우고(`clean`) 마이그레이션을 처음부터 다시 돌린다.
/// 시드 사용자도 다시 들어간다. `local` 프로파일에서만 켜지고, 기본값은 `application-local.yaml`에 있다.
/// 데이터를 남기고 싶으면 `nexus.local.reset-db: false` (또는 환경변수 `NEXUS_LOCAL_RESET_DB=false`).
@Configuration
@Profile("local")
@ConditionalOnProperty(name = "nexus.local.reset-db", havingValue = "true")
public class LocalDatabaseReset {

    @Bean
    FlywayMigrationStrategy cleanThenMigrate() {
        return flyway -> {
            flyway.clean();
            flyway.migrate();
        };
    }
}
