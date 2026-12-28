package com.nexus.canvas.infrastructure;

import com.nexus.canvas.application.ApplicationConfiguration;
import org.springframework.context.annotation.Import;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/// 백엔드 전체(application 빈 + infrastructure 구현 + 도메인 엔티티 매핑)를 켠다.
/// 실행 모듈(`was` 등)의 시작 클래스에 붙인다.
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Import({ApplicationConfiguration.class, InfrastructureConfiguration.class})
public @interface EnableNexus {
}
