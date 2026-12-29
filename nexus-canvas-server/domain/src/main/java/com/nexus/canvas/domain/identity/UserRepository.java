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

    /// 전체 사용자 목록 (멘션·담당자·초대 목록, `GET /users`).
    List<User> findAll();

    /// 가입한 사용자 수. 맨 처음 가입한 계정을 `SYSTEM_ADMIN`으로 정할 때 쓴다.
    long count();

    boolean existsByLoginId(LoginId loginId);
}
