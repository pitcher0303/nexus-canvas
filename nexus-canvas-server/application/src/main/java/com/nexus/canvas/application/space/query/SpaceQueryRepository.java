package com.nexus.canvas.application.space.query;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import java.util.List;
import java.util.Optional;

/// 스페이스 조회 포트 (구현은 infrastructure, QueryDSL). 읽기 전용이다.
public interface SpaceQueryRepository {

    /// 내가 멤버인 스페이스 전부 (보관된 것 포함, archived로 구분) + 내 즐겨찾기.
    List<SpaceView> findMySpaces(UserId me);

    /// 스페이스 하나. 멤버인지는 따지지 않는다 (권한은 서비스가 확인). pinned는 viewer의 값이다.
    Optional<SpaceView> findSpace(SpaceId id, UserId viewer);
}
