package com.nexus.canvas.domain.common;

import java.time.Instant;

/**
 * 도메인 이벤트 공통 인터페이스. 애그리거트가 상태를 바꾸면서 기록하고,
 * 저장할 때 Spring Data가 발행한다. 받는 쪽은 @TransactionalEventListener로 커밋 뒤에 처리한다.
 */
public interface DomainEvent {

    Instant occurredAt();
}
