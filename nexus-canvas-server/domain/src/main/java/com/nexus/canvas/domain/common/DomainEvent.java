package com.nexus.canvas.domain.common;

import java.time.Instant;

/// 도메인 이벤트 공통 인터페이스. 애그리거트가 상태를 바꾸면서 기록하고,
/// 저장할 때 Spring Data가 발행한다. 받는 쪽은 @TransactionalEventListener로 커밋 뒤에 처리한다.
///
/// 예외: [com.nexus.canvas.domain.work.NodeEvent]는 애그리거트가 기록하지 않고 NodeTree가 만들어
/// 서비스가 발행한다. 노드 활동 기록은 노드 변경과 같이 커밋되도록 BEFORE_COMMIT으로 받는다.
public interface DomainEvent {

    Instant occurredAt();
}
