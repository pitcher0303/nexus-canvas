package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.identity.UserId;
import java.util.List;
import java.util.Optional;

/// 스페이스 저장소 (구현은 infrastructure).
public interface SpaceRepository {

    Space save(Space space);

    Optional<Space> findById(SpaceId id);

    /// 지금 키 또는 예전 키로 찾는다 (예전 표시 키 주소 처리용).
    Optional<Space> findByKeyOrHistory(SpaceKey key);

    List<Space> findAllByMember(UserId userId);

    /// 전체 공개 스페이스 모두 (새 사용자를 멤버로 넣을 때 쓴다).
    List<Space> findAllOpenToAll();

    /// 키를 쓸 수 있는가. 다른 스페이스가 지금 쓰거나 예전에 쓰던 키면 false.
    /// 자기 스페이스의 예전 키는 다시 쓸 수 있다. 새 스페이스를 만들 때는 `self`에 `null`을 넘긴다.
    boolean isKeyAvailable(SpaceKey key, SpaceId self);
}
