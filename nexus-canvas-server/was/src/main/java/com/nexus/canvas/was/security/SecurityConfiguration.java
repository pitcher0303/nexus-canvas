package com.nexus.canvas.was.security;

import com.nexus.canvas.domain.identity.UserRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

/// API 보안. 로그인하지 않은 요청은 401이다. 실제 로그인(세션·OIDC)은 아직 없고,
/// `local` 프로파일에서만 `X-User-Id` 헤더로 로그인한 것으로 본다 (이때만 CSRF를 끄고 세션을 만들지 않는다).
@Configuration
@EnableWebSecurity
public class SecurityConfiguration {

    @Profile("!local")
    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) {
        http.authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html", "/scalar/**", "/favicon.svg")
                .permitAll()
                .anyRequest().authenticated());
        http.exceptionHandling(handling -> handling
                .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)));
        return http.build();
    }

    @Primary
    @Profile("local")
    @Bean
    SecurityFilterChain localSecurityFilterChain(HttpSecurity http, UserRepository userRepository) {
        http.authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html", "/scalar/**", "/favicon.svg")
                .permitAll()
                // 브라우저의 WebSocket은 핸드셰이크에 헤더를 못 붙인다. local에서는 연결(STOMP CONNECT)의
                // X-User-Id로 인증한다 (StompAuthenticationInterceptor). 운영 체인은 핸드셰이크도 로그인이 필요하다.
                .requestMatchers("/ws/**").permitAll()
                .anyRequest().authenticated());
        http.exceptionHandling(handling -> handling
                .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)));
        http.csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(new LocalHeaderAuthenticationFilter(userRepository),
                        AnonymousAuthenticationFilter.class);
        return http.build();
    }
}
