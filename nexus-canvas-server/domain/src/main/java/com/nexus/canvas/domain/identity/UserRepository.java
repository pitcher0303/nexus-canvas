package com.nexus.canvas.domain.identity;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/// 사용자 저장소 (구현은 infrastructure).
public interface UserRepository {

    User save(User user);

    Optional<User> findById(UserId id);

    Optional<User> findByLoginId(LoginId loginId);

    List<User> findAllByIds(Collection<UserId> ids);

    boolean existsByLoginId(LoginId loginId);
}
