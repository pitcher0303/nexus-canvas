package com.nexus.canvas.was.security;

import com.nexus.canvas.application.identity.UserView;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.core.oidc.IdTokenClaimNames;

/// 공급자(Keycloak 등)에서 막 돌아온 로그인 결과. 세션에 남기는 것이 아니라
/// [OidcLoginSuccessHandler]가 [AuthenticatedUser] 세션으로 바꾸거나 선택 화면으로 보내는 데만 쓴다.
///
/// `userView`가 null이면 이 외부 계정에 연결된 사용자가 없다 (선택 화면으로 간다).
public class NexusOidcUser extends DefaultOidcUser {
    private final transient UserView userView;

    public NexusOidcUser(OidcUser oidcUser, UserView userView) {
        super(oidcUser.getAuthorities(), oidcUser.getIdToken(), oidcUser.getUserInfo(), IdTokenClaimNames.SUB);
        this.userView = userView;
    }

    public UserView getUserView() {
        return userView;
    }

    public String getIssuerValue() {
        return getIdToken().getIssuer() == null ? null : getIdToken().getIssuer().toString();
    }

    public PendingExternalIdentity toPending() {
        return new PendingExternalIdentity(getIssuerValue(), getSubject(), getEmail(), getFullName(), getPreferredUsername());
    }
}
