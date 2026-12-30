package com.nexus.canvas.was.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

/// 공급자(Keycloak 등) 로그인이 끝난 뒤.
///
/// - 연결된 계정이 있으면 세션을 [AuthenticatedUser]로 바꾸고 돌아갈 주소로 보낸다.
/// - 없으면 로그인 상태를 지우고 외부 계정 정보만 세션에 둔 채 선택 화면으로 보낸다.
///   (새 계정 만들기 / 기존 계정에 연결: `AuthController`의 `/api/auth/pending/**`)
@Component
@RequiredArgsConstructor
public class OidcLoginSuccessHandler implements AuthenticationSuccessHandler {
    private final SessionLogin sessionLogin;
    private final NexusAuthProperties properties;

    @Override
    public void onAuthenticationSuccess(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        String requested = sessionLogin.takeRedirect(request);
        String target = properties.isAllowed(requested) ? requested : properties.defaultRedirectUri();
        if (!(authentication.getPrincipal() instanceof NexusOidcUser oidcUser)) {
            sessionLogin.clear(request, response);
            response.sendRedirect(properties.failureRedirectUri());
        } else if (oidcUser.getUserView() != null) {
            sessionLogin.login(request, response, oidcUser.getUserView());
            response.sendRedirect(target);
        } else {
            sessionLogin.clear(request, response);
            sessionLogin.holdPending(request, oidcUser.toPending());
            response.sendRedirect(properties.pendingRedirectUri());
        }
    }
}
