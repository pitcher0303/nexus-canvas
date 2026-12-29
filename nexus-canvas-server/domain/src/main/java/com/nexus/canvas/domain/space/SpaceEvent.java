package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.DomainEvent;
import com.nexus.canvas.domain.identity.UserId;
import java.time.Instant;

/// 스페이스에서 일어난 일. [Space]가 기록하고 저장할 때 Spring Data가 발행한다.
///
/// - `Created`: 스페이스가 만들어짐 (messaging이 `#key-general` 채널 생성)
/// - `KeyChanged`: 표시 키가 바뀜 (실시간으로 바뀐 표시 키 알리기)
/// - `MemberAdded`, `MemberRemoved`: 멤버가 들어오거나 나감 (messaging이 스페이스 채널·스레드 멤버를 맞춘다)
public sealed interface SpaceEvent extends DomainEvent {

    SpaceId spaceId();

    record Created(SpaceId spaceId, SpaceKey key, UserId creator, Instant occurredAt) implements SpaceEvent {
    }

    record KeyChanged(SpaceId spaceId, SpaceKey from, SpaceKey to, Instant occurredAt) implements SpaceEvent {
    }

    record MemberAdded(SpaceId spaceId, UserId userId, Instant occurredAt) implements SpaceEvent {
    }

    record MemberRemoved(SpaceId spaceId, UserId userId, Instant occurredAt) implements SpaceEvent {
    }
}
