package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.DomainEvent;
import java.time.Instant;

/// 사용자가 가입했다. 받는 쪽: 전체 공개 스페이스에 멤버로 넣기 (application/space).
public record UserRegistered(UserId userId, Instant occurredAt) implements DomainEvent {
}
