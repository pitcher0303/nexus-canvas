package com.nexus.canvas.application.space.query;

import com.nexus.canvas.domain.identity.UserId;
import java.util.List;

/// 스페이스 목록 조회 포트 (구현은 infrastructure, QueryDSL). 읽기 전용이다.
public interface SpaceQueryRepository {

    /// 내가 멤버인 스페이스 전부 (보관된 것 포함, archived로 구분) + 내 즐겨찾기.
    List<SpaceView> findMySpaces(UserId me);
}
