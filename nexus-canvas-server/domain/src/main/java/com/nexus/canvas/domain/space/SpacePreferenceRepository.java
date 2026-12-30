package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.identity.UserId;
import java.util.List;
import java.util.Optional;

/// 스페이스 개인 설정 저장소 (구현은 infrastructure).
/// 스페이스를 지울 때 그 스페이스의 설정도 같이 지운다 (서비스 또는 DB CASCADE).
public interface SpacePreferenceRepository {

    SpacePreference save(SpacePreference preference);

    Optional<SpacePreference> findByUserAndSpace(UserId userId, SpaceId spaceId);

    /// 스페이스 목록에 즐겨찾기를 붙일 때 쓴다.
    List<SpacePreference> findAllByUser(UserId userId);

    /// 이 스페이스를 즐겨찾기한 사람들. 즐겨찾기 = 노드 상태 변경 알림 구독이다.
    List<UserId> findUsersWhoPinned(SpaceId spaceId);
}
