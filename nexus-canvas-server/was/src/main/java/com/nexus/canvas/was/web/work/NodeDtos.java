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
import io.swagger.v3.oas.annotations.media.Schema;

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
    @Schema(description = "노드 생성 요청")
    public record CreateNodeRequest(
            @Schema(description = "상위 노드 ID (생략 시 루트 노드)") String parentId,
            @Schema(description = "제목") String title,
            @Schema(description = "설명") String desc,
            @Schema(description = "담당자 사용자 ID (생략하면 담당자 없음)") String assigneeId,
            @Schema(description = "우선순위 (HIGH, MID, LOW)") String priority,
            @Schema(description = "시작일") LocalDate start,
            @Schema(description = "마감일") LocalDate due,
            @Schema(description = "배치 기준 형제 노드 ID") String nearId,
            @Schema(description = "기준 노드 뒤에 둘지 여부 (기본 true)") Boolean nearAfter,
            @Schema(description = "이 노드를 만든 원본 메시지 ID (그 방에 시스템 메시지가 남는다)") String originMessageId
    ) {
    }

    /// 보낸 필드만 바꾼다 (null은 바꾸지 않음). `assigneeId`가 빈 문자열(`""`)이면 담당자를 비운다.
    @Schema(description = "노드 수정 요청 (보낸 필드만 변경)")
    public record UpdateNodeRequest(
            @Schema(description = "제목") String title,
            @Schema(description = "설명") String desc,
            @Schema(description = "담당자 사용자 ID (빈 문자열이면 담당자를 비운다)") String assigneeId,
            @Schema(description = "우선순위 (HIGH, MID, LOW)") String priority,
            @Schema(description = "스테이지 ID") String stageId
    ) {
    }

    @Schema(description = "노드 기간 변경 요청")
    public record PeriodRequest(
            @Schema(description = "시작일") LocalDate start,
            @Schema(description = "마감일") LocalDate due,
            @Schema(description = "하위 노드 기간도 함께 이동할지 여부") Boolean withChildren
    ) {
    }

    /// `inside`가 true면 `targetId`의 마지막 하위로 넣는다 (`after`는 무시). 아니면 `targetId` 앞/뒤로 옮긴다.
    @Schema(description = "노드 이동 요청")
    public record MoveRequest(
            @Schema(description = "대상 노드 ID") String targetId,
            @Schema(description = "대상 노드 뒤로 보낼지 여부 (기본 true)") Boolean after,
            @Schema(description = "대상 노드의 마지막 하위로 넣을지 여부 (true면 after 무시)") Boolean inside
    ) {
    }

    @Schema(description = "상위 노드로 감싸기 요청")
    public record WrapRequest(
            @Schema(description = "새 상위 노드 제목") String title,
            @Schema(description = "새 상위 노드 담당자 사용자 ID") String assigneeId,
            @Schema(description = "새 상위 노드 설명") String desc
    ) {
    }

    @Schema(description = "노드 댓글 작성 요청")
    public record CommentRequest(
            @Schema(description = "댓글 내용") String text
    ) {
    }

    @Schema(description = "스프린트 생성·수정 요청")
    public record SprintRequest(
            @Schema(description = "스프린트 이름") String name,
            @Schema(description = "시작일") LocalDate start,
            @Schema(description = "종료일") LocalDate end
    ) {
    }

    /// `rank`는 같은 상위 안 형제 순서 키다. 문자열 사전순으로 정렬한다 (숫자가 아니다).
    @Schema(description = "노드 응답")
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
    @Schema(description = "노드 변경 결과")
    public record NodeChangesResponse(
            @Schema(description = "새로 생성된 노드") List<NodeResponse> created,
            @Schema(description = "변경된 노드 전체") List<NodeResponse> updated,
            @Schema(description = "연쇄로 다시 열린 상위 노드") List<NodeResponse> reopened
    ) {

        static NodeChangesResponse from(NodeChanges changes) {
            return new NodeChangesResponse(NodeResponse.from(changes.created()),
                    NodeResponse.from(changes.updated()), NodeResponse.from(changes.reopened()));
        }
    }

    /// `type`: SYSTEM·COMMENT·CHAT. CHAT이면 `messageId`·`channelId`·`how`가 있다.
    @Schema(description = "노드 활동 내역 (type: SYSTEM, COMMENT, CHAT)")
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

    @Schema(description = "노드 첨부 파일")
    public record NodeFileResponse(FileRef file, String userId, Instant at, String source, String messageId,
                                   String channelId) {

        static NodeFileResponse from(NodeFileView view) {
            return new NodeFileResponse(FileRef.from(view.file()),
                    view.userId().value(), view.at(), view.source().name(),
                    view.messageId() == null ? null : view.messageId().value(),
                    view.channelId() == null ? null : view.channelId().value());
        }
    }

    @Schema(description = "노드별 첨부 파일 수")
    public record FileCountResponse(String nodeId, long count) {

        static FileCountResponse from(NodeFileCount count) {
            return new FileCountResponse(count.nodeId().value(), count.count());
        }
    }

    @Schema(description = "스프린트 응답")
    public record SprintResponse(String id, String spaceId, String name, LocalDate start, LocalDate end) {

        static SprintResponse from(SprintView view) {
            return new SprintResponse(view.id().value(), view.spaceId().value(), view.name(), view.start(),
                    view.end());
        }
    }

    @Schema(description = "스프린트 삭제 결과")
    public record SprintRemovalResponse(
            @Schema(description = "삭제된 스프린트") SprintResponse removed,
            @Schema(description = "기간이 변경된 노드 목록") List<NodeResponse> changed
    ) {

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
