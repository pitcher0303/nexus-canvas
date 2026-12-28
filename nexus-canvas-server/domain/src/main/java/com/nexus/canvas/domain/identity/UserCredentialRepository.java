package com.nexus.canvas.domain.identity;

import java.util.Optional;

/// 사용자 로그인 수단 저장소 (구현은 infrastructure).
public interface UserCredentialRepository {

    UserCredential save(UserCredential credential);

    Optional<UserCredential> findByUserId(UserId userId);

    /// OAuth2/OIDC 로그인 때 (issuer, subject)로 찾는다.
    Optional<UserCredential> findByIdentity(String issuer, String subject);
}
