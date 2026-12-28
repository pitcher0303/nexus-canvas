package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.DomainEvent;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.StageId;
import java.time.Instant;

/// 노드에서 일어난 일. NodeTree가 만들어 [TreeChange#events]에 담고, 서비스가 발행한다.
/// actor는 그 일을 일으킨 사용자다 (규칙으로 다시 열린 상위 노드의 변경도 일으킨 사람의 이름으로 남는다).
///
/// - StageChanged: 스테이지가 바뀜 (노드 활동 기록)
/// - Assigned: 담당자가 바뀜 (노드 활동 기록, 알림)
/// - Completed, Reopened: 완료가 되었거나 완료에서 열린 상태로 돌아감 (채팅 스레드 맞추기)
/// - Deleted, Restored: 삭제됨, 되살림 (노드 활동 기록, 채팅 스레드 닫기·맞추기)
public sealed interface NodeEvent extends DomainEvent {

    NodeId nodeId();

    SpaceId spaceId();

    UserId actor();

    record StageChanged(NodeId nodeId, SpaceId spaceId, StageId from, StageId to,
                        UserId actor, Instant occurredAt) implements NodeEvent {
    }

    record Assigned(NodeId nodeId, SpaceId spaceId, UserId from, UserId to,
                    UserId actor, Instant occurredAt) implements NodeEvent {
    }

    record Completed(NodeId nodeId, SpaceId spaceId, UserId actor, Instant occurredAt) implements NodeEvent {
    }

    record Reopened(NodeId nodeId, SpaceId spaceId, UserId actor, Instant occurredAt) implements NodeEvent {
    }

    record Deleted(NodeId nodeId, SpaceId spaceId, UserId actor, Instant occurredAt) implements NodeEvent {
    }

    record Restored(NodeId nodeId, SpaceId spaceId, UserId actor, Instant occurredAt) implements NodeEvent {
    }
}
