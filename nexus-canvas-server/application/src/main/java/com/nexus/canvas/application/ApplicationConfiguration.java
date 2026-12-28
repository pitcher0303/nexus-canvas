package com.nexus.canvas.application;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;

/// application 모듈의 빈(리스너·서비스)을 스캔한다. `@EnableNexus`가 가져온다.
@ComponentScan(basePackages = "com.nexus.canvas.application")
@Configuration
public class ApplicationConfiguration {

    /// 서비스가 "지금"을 읽는 시계. 서버 시간대는 Asia/Seoul이다 (방해 금지 시간, "오늘" 계산).
    /// 시각 값(Instant)은 시간대와 무관하다.
    @Bean
    public Clock clock() {
        return Clock.system(ZoneId.of("Asia/Seoul"));
    }
}
