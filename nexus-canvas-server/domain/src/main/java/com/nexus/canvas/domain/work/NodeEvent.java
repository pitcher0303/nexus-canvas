package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.DomainEvent;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.StageId;
import java.time.Instant;

/// 노드에서 일어난 일. 트리 변경은 NodeTree가 만들어 [NodeGraphChange#events]에 담고 서비스가 발행한다.
/// 첨부 변경(FileAttached 등)은 [NodeAttachment]·[NodeFileHidden]이 기록하고 저장할 때 Spring Data가 발행한다.
/// actor는 그 일을 일으킨 사용자다 (규칙으로 다시 열린 상위 노드의 변경도 일으킨 사람의 이름으로 남는다).
///
/// - StageChanged: 스테이지가 바뀜 (노드 활동 기록)
/// - Assigned: 담당자가 바뀜 (노드 활동 기록, 알림)
/// - Completed, Reopened: 완료가 되었거나 완료에서 열린 상태로 돌아감 (알림 등. 스레드는 노드 상태와 무관하다)
/// - Deleted, Restored: 삭제됨, 되살림 (노드 활동 기록)
/// - FileAttached, FileDetached, FileHidden: 노드 첨부가 바뀜 (노드 활동 기록)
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

    /// 파일이 노드에 첨부됨. 파일 이름은 기록용으로 이벤트에 담는다.
    record FileAttached(NodeId nodeId, SpaceId spaceId, FileId fileId, String fileName,
                        UserId actor, Instant occurredAt) implements NodeEvent {
    }

    /// 노드에서 첨부가 떨어짐
    record FileDetached(NodeId nodeId, SpaceId spaceId, FileId fileId, String fileName,
                        UserId actor, Instant occurredAt) implements NodeEvent {
    }

    /// 대화에서 온 파일을 이 노드 목록에서 뺌 (메시지에는 남는다)
    record FileHidden(NodeId nodeId, SpaceId spaceId, FileId fileId, String fileName,
                      UserId actor, Instant occurredAt) implements NodeEvent {
    }
}
