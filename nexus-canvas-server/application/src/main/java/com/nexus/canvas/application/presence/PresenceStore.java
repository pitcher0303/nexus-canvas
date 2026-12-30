package com.nexus.canvas.application.presence;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/// 접속 표시 저장소 (포트). 사라져도 되는 값이라 DB가 아니라 메모리나 Redis에 둔다.
/// 지금 구현은 서버 한 대용 메모리(`infrastructure`)다. 여러 대로 늘릴 때 Redis 구현으로 바꾼다.
///
/// - 키는 (스페이스, 노드, 사용자)다. 같은 키로 넣으면 덮어쓴다.
/// - Redis 구현 메모: 키마다 `PXAT expiresAt`으로 넣으면 만료가 자연스럽고, `removeBySession`을 위해
///   세션별 키 집합을 따로 둔다. `removeExpired`는 키 만료 알림(keyspace event)이나 점수가 만료 시각인
///   정렬 집합으로 구현한다.
public interface PresenceStore {

    /// 넣거나 덮어쓴다. 이전 값이 있었으면 돌려준다 (모드가 바뀌었는지 보려고).
    Optional<Presence> put(Presence presence);

    /// 지운다. 있었으면 그 값을 돌려준다.
    Optional<Presence> remove(SpaceId spaceId, NodeId nodeId, UserId userId);

    /// 그 연결이 남긴 표시를 전부 지우고 돌려준다.
    List<Presence> removeBySession(String sessionId);

    /// 아직 만료되지 않은 표시 (스페이스 단위)
    List<Presence> findBySpace(SpaceId spaceId, Instant now);

    /// 만료된 표시를 전부 지우고 돌려준다.
    List<Presence> removeExpired(Instant now);
}
