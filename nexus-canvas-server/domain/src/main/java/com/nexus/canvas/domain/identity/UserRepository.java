package com.nexus.canvas.domain.identity;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * 사용자 저장소 (구현은 infrastructure).
 */
public interface UserRepository {

    User save(User user);

    Optional<User> findById(UserId id);

    Optional<User> findByLoginId(LoginId loginId);

    /** OAuth2/OIDC 로그인 때 (issuer, subject)로 찾는다. */
    Optional<User> findByIdentity(String issuer, String subject);

    List<User> findAllByIds(Collection<UserId> ids);

    boolean existsByLoginId(LoginId loginId);
}
