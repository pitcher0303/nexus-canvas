package com.nexus.canvas.infrastructure;

import com.nexus.canvas.infrastructure.storage.s3.S3StorageConfiguration;
import com.querydsl.jpa.impl.JPAQueryFactory;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@EntityScan(basePackages = "com.nexus.canvas.domain")
@ComponentScan(basePackages = "com.nexus.canvas.infrastructure")
@EnableJpaRepositories(basePackages = "com.nexus.canvas.infrastructure")
@Configuration
@Import(S3StorageConfiguration.class)
public class InfrastructureConfiguration {
    @PersistenceContext
    private EntityManager entityManager;

    @Bean
    public JPAQueryFactory jpaQueryFactory() {
        return new JPAQueryFactory(entityManager);
    }
}
