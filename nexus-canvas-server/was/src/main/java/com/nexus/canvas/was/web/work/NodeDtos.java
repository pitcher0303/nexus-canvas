package com.nexus.canvas.was.web.work;

import com.nexus.canvas.application.space.SprintService.SprintRemoval;
import com.nexus.canvas.application.space.SprintService.SprintView;
import com.nexus.canvas.application.work.NodeChanges;
import com.nexus.canvas.application.work.NodeView;
import com.nexus.canvas.application.work.query.ActivityView;
import com.nexus.canvas.application.work.query.NodeFileCount;
import com.nexus.canvas.application.work.query.NodeFileView;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.work.Priority;
import com.nexus.canvas.was.web.file.FileRef;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/// 노드·스프린트 API의 요청·응답 모양. 응답은 도메인 ID(record)를 글자로 풀어 내보낸다.
public final class NodeDtos {

    private NodeDtos() {
    }

    /// `nearId`가 있으면 그 노드의 앞(`nearAfter` false)·뒤(true, 기본)에 넣고, 없으면 같은 상위의 맨 뒤에 넣는다.
    /// `parentId`가 없으면 루트 노드다. 기간을 안 주면 기준 노드(near 또는 상위)의 기간을 물려받는다.
    /// `originMessageId`: 이 메시지로 만든 노드 (채팅 "이 메시지로 노드 만들기"). 그 방에 시스템 메시지가 남는다.
    public record CreateNodeRequest(String parentId, String title, String desc, String assigneeId, String priority,
                                    LocalDate start, LocalDate due, String nearId, Boolean nearAfter,
                                    String originMessageId) {
    }

    /// 보낸 필드만 바꾼다 (null은 바꾸지 않음). `assigneeId`가 빈 문자열(`""`)이면 담당자를 비운다.
    public record UpdateNodeRequest(String title, String desc, String assigneeId, String priority, String stageId) {
    }

    public record PeriodRequest(LocalDate start, LocalDate due, Boolean withChildren) {
    }

    /// `inside`가 true면 `targetId`의 마지막 하위로 넣는다 (`after`는 무시). 아니면 `targetId` 앞/뒤로 옮긴다.
    public record MoveRequest(String targetId, Boolean after, Boolean inside) {
    }

    /// `desc`: 새 상위 노드의 설명 (마크다운, 없으면 빈 값)
    public record WrapRequest(String title, String assigneeId, String desc) {
    }

    public record CommentRequest(String text) {
    }

    public record SprintRequest(String name, LocalDate start, LocalDate end) {
    }

    /// `rank`는 같은 상위 안 형제 순서 키다. 문자열 사전순으로 정렬한다 (숫자가 아니다).
    public record NodeResponse(String id, String spaceId, String key, int number, String parentId, String rank,
                               String title, String desc, String stageId, String assigneeId, String priority,
                               LocalDate start, LocalDate due, boolean deleted) {

        public static NodeResponse from(NodeView view) {
            return new NodeResponse(view.id().value(), view.spaceId().value(), view.key(), view.number(),
                    view.parentId() == null ? null : view.parentId().value(), view.rank(), view.title(),
                    view.desc(), view.stageId().value(),
                    view.assigneeId() == null ? null : view.assigneeId().value(), view.priority().name(),
                    view.start(), view.due(), view.deleted());
        }

        public static List<NodeResponse> from(List<NodeView> views) {
            return views.stream().map(NodeResponse::from).toList();
        }
    }

    /// 이번 요청으로 바뀐 노드 전부(`updated`), 그중 새로 만든 것(`created`), 다시 열린 것(`reopened`, 요청한 노드 제외)
    public record NodeChangesResponse(List<NodeResponse> created, List<NodeResponse> updated,
                                      List<NodeResponse> reopened) {

        static NodeChangesResponse from(NodeChanges changes) {
            return new NodeChangesResponse(NodeResponse.from(changes.created()),
                    NodeResponse.from(changes.updated()), NodeResponse.from(changes.reopened()));
        }
    }

    /// `type`: SYSTEM·COMMENT·CHAT. CHAT이면 `messageId`·`channelId`·`how`가 있다.
    public record ActivityResponse(String id, String nodeId, String actorId, Instant at, String type, String text,
                                   String messageId, String channelId, String how) {

        static ActivityResponse from(ActivityView view) {
            return new ActivityResponse(view.id(), view.nodeId().value(),
                    view.actorId() == null ? null : view.actorId().value(), view.at(), view.type().name(),
                    view.text(), view.messageId() == null ? null : view.messageId().value(),
                    view.channelId() == null ? null : view.channelId().value(),
                    view.how() == null ? null : view.how().name());
        }
    }

    public record NodeFileResponse(FileRef file, String userId, Instant at, String source, String messageId,
                                   String channelId) {

        static NodeFileResponse from(NodeFileView view) {
            return new NodeFileResponse(FileRef.from(view.file()),
                    view.userId().value(), view.at(), view.source().name(),
                    view.messageId() == null ? null : view.messageId().value(),
                    view.channelId() == null ? null : view.channelId().value());
        }
    }

    public record FileCountResponse(String nodeId, long count) {

        static FileCountResponse from(NodeFileCount count) {
            return new FileCountResponse(count.nodeId().value(), count.count());
        }
    }

    public record SprintResponse(String id, String spaceId, String name, LocalDate start, LocalDate end) {

        static SprintResponse from(SprintView view) {
            return new SprintResponse(view.id().value(), view.spaceId().value(), view.name(), view.start(),
                    view.end());
        }
    }

    public record SprintRemovalResponse(SprintResponse removed, List<NodeResponse> changed) {

        static SprintRemovalResponse from(SprintRemoval removal) {
            return new SprintRemovalResponse(SprintResponse.from(removal.removed()),
                    NodeResponse.from(removal.changed()));
        }
    }

    /// 우선순위(HIGH·MID·LOW)를 글자로 받는다. 비어 있으면 null(기본값 또는 안 바꿈), 틀리면 400.
    static Priority priority(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Priority.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new DomainException.Invalid("우선순위는 HIGH, MID, LOW 중 하나입니다");
        }
    }
}
