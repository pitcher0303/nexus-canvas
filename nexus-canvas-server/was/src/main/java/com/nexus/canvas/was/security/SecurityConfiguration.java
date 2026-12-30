package com.nexus.canvas.was.security;

import com.nexus.canvas.application.identity.AuthService;
import com.nexus.canvas.domain.identity.UserRepository;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;

/// API 보안. 로그인하지 않은 요청은 401이다.
///
/// - 로그인: 서버 세션(쿠키). 아이디·비밀번호는 `AuthController`, 외부 계정(OIDC)은 `oauth2Login`이 받아
///   [OidcLoginSuccessHandler]가 같은 세션 형식([AuthenticatedUser])으로 바꾼다.
/// - CSRF는 쓰지 않는다 (결정). 세션 쿠키는 SameSite 기본값에 맡긴다.
/// - `local` 프로파일에서만 `X-User-Id` 헤더로 로그인한 것으로 본다 (세션 로그인도 같이 쓸 수 있다).
@Configuration
@EnableWebSecurity
@EnableConfigurationProperties(NexusAuthProperties.class)
public class SecurityConfiguration {
    private static final String[] PUBLIC_PATHS = {
            "/actuator/health/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html", "/scalar/**", "/favicon.svg"
    };

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, Environment environment,
                                            UserRepository userRepository, AuthService authService,
                                            ObjectProvider<ClientRegistrationRepository> clients,
                                            OidcLoginSuccessHandler successHandler,
                                            OidcLoginFailureHandler failureHandler) {
        boolean local = environment.acceptsProfiles(Profiles.of("local"));
        http.authorizeHttpRequests(auth -> {
            auth.requestMatchers(PUBLIC_PATHS).permitAll();
            auth.requestMatchers("/oauth2/**", "/login/oauth2/**").permitAll();
            auth.requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/register", "/api/auth/logout").permitAll();
            auth.requestMatchers(HttpMethod.GET, "/api/auth/oauth2/*", "/api/auth/providers").permitAll();
            // 처음 실행: 사용자가 없을 때 관리자 계정 만들기 (설정 코드로 막는다)
            auth.requestMatchers("/api/auth/setup").permitAll();
            // 선택 화면: 아직 로그인 전이다. 컨트롤러가 세션의 외부 계정 정보를 확인한다.
            auth.requestMatchers("/api/auth/pending", "/api/auth/pending/*").permitAll();
            if (local) {
                // 브라우저의 WebSocket은 핸드셰이크에 헤더를 못 붙인다. local에서는 연결(STOMP CONNECT)의
                // X-User-Id로 인증한다 (StompAuthenticationInterceptor). 그 밖에는 핸드셰이크도 로그인이 필요하다.
                auth.requestMatchers("/ws/**").permitAll();
            }
            auth.anyRequest().authenticated();
        });
        http.exceptionHandling(handling -> handling
                .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)));
        http.csrf(AbstractHttpConfigurer::disable);
        http.logout(logout -> logout
                .logoutRequestMatcher(PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/auth/logout"))
                .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)));
        // 공급자(client registration)가 설정된 환경에서만 외부 계정 로그인을 켠다.
        if (clients.getIfAvailable() != null) {
            http.oauth2Login(oauth2 -> oauth2
                    .userInfoEndpoint(userInfo -> userInfo.oidcUserService(new NexusOidcUserService(authService)))
                    .successHandler(successHandler)
                    .failureHandler(failureHandler));
        }
        if (local) {
            http.addFilterBefore(new LocalHeaderAuthenticationFilter(userRepository), AnonymousAuthenticationFilter.class);
        }
        return http.build();
    }
}
