package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.DomainEvent;
import java.time.Instant;

/**
 * 사용자가 비활성(퇴사)되었다. 받는 쪽: 기존 세션 끝내기, 웹소켓 연결 닫기 (was).
 * 이미 비활성인 사용자에게는 다시 내지 않는다.
 */
public record UserDeactivated(UserId userId, Instant occurredAt) implements DomainEvent {
}
