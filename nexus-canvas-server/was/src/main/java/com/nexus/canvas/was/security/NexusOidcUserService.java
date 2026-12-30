package com.nexus.canvas.was.security;

import com.nexus.canvas.application.identity.AuthService;
import com.nexus.canvas.application.identity.LoginFailedException;
import com.nexus.canvas.application.identity.UserView;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.NonNull;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/// 공급자에서 받은 (issuer, subject)로 연결된 사용자를 찾는다. 이메일·loginId로 합치지 않는다 (domain-model 4.1).
/// 연결된 계정이 없으면 [NexusOidcUser.getUserView]가 null이고, 비활성 사용자면 로그인 실패다.
@RequiredArgsConstructor
public class NexusOidcUserService extends OidcUserService {
    public static final String DEACTIVATED_ERROR = "account_deactivated";

    private final AuthService authService;

    @NonNull
    @Override
    public OidcUser loadUser(@NonNull OidcUserRequest userRequest) throws OAuth2AuthenticationException {
        OidcUser oidcUser = super.loadUser(userRequest);
        String issuer = oidcUser.getIssuer() == null ? null : oidcUser.getIssuer().toString();
        try {
            UserView userView = authService.loginWithIdentity(issuer, oidcUser.getSubject()).orElse(null);
            return new NexusOidcUser(oidcUser, userView);
        } catch (LoginFailedException failed) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error(DEACTIVATED_ERROR, failed.getMessage(), null), failed.getMessage(), failed);
        }
    }
}
