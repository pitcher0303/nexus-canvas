package com.nexus.canvas.application;

import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;

/// application 모듈의 빈(리스너·서비스)을 스캔한다. `@EnableNexus`가 가져온다.
@ComponentScan(basePackages = "com.nexus.canvas.application")
@Configuration
public class ApplicationConfiguration {
}
