package com.nexus.canvas.was.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/// 공급자 로그인이 실패하면 웹앱 로그인 화면(`nexus.auth.failure-redirect-uri`)으로 `?error=메시지`를 붙여 보낸다.
/// 비활성 계정이면 그 사실을, 나머지는 공급자 오류를 그대로 보이지 않고 한 문장으로 알린다.
@Component
@RequiredArgsConstructor
public class OidcLoginFailureHandler implements AuthenticationFailureHandler {
    private final NexusAuthProperties properties;

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
                                        AuthenticationException exception) throws IOException {
        String message = exception instanceof OAuth2AuthenticationException oauth2
                && NexusOidcUserService.DEACTIVATED_ERROR.equals(oauth2.getError().getErrorCode())
                ? oauth2.getMessage() : "외부 계정으로 로그인하지 못했습니다";
        String base = properties.failureRedirectUri();
        String separator = base.contains("?") ? "&" : "?";
        response.sendRedirect(base + separator + "error=" + URLEncoder.encode(message, StandardCharsets.UTF_8));
    }
}
