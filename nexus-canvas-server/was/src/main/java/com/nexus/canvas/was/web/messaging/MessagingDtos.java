package com.nexus.canvas.was.web.messaging;

import com.nexus.canvas.application.messaging.query.ChannelView;
import com.nexus.canvas.application.messaging.query.MessageView;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.SharedFrom;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.was.web.file.FileRef;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Slice;

/// 채팅 API의 요청·응답 모양. 응답은 도메인 ID(record)를 글자로 풀어 내보낸다.
/// 실시간(STOMP)으로 보내는 내용도 같은 응답 모양을 쓴다 (`websocket/StompRealtimePublisher`).
public final class MessagingDtos {

    private MessagingDtos() {
    }

    /// `type`: SELF · DM · GROUP · CHANNEL (대소문자 무시). DM은 `memberIds`에 상대 한 명, GROUP은 `name`과 멤버,
    /// CHANNEL은 `spaceId`·`name`과 그 스페이스 멤버 중 고른 사람. 나는 항상 멤버로 들어간다.
    @Schema(description = "대화방 열기·생성 요청")
    public record OpenChannelRequest(
            @Schema(description = "대화방 종류 (SELF, DM, GROUP, CHANNEL)") String type,
            @Schema(description = "대화방 이름 (GROUP·CHANNEL)") String name,
            @Schema(description = "참여자 사용자 ID 목록 (본인은 자동 포함)") List<String> memberIds,
            @Schema(description = "소속 스페이스 ID (CHANNEL 전용)") String spaceId
    ) {
    }

    /// 보낸 필드만 바꾼다 (null은 바꾸지 않음). `name`은 GROUP·CHANNEL만, `muted`·`hidden`은 나만의 값이다.
    @Schema(description = "대화방 설정 수정 요청 (보낸 필드만 변경)")
    public record UpdateChannelRequest(
            @Schema(description = "대화방 이름 (GROUP·CHANNEL)") String name,
            @Schema(description = "알림 끄기 여부 (내 설정)") Boolean muted,
            @Schema(description = "숨김 여부 (내 설정)") Boolean hidden
    ) {
    }

    @Schema(description = "대화방 멤버 교체 요청")
    public record MembersRequest(
            @Schema(description = "멤버 사용자 ID 목록 (전체 교체)") List<String> memberIds
    ) {
    }

    @Schema(description = "스레드 종료 여부 변경 요청")
    public record ClosedRequest(
            @Schema(description = "종료 여부") Boolean closed
    ) {
    }

    /// `alsoTo`: 스레드에서 보낸 글을 그 방에도 같은 글로 한 번 더 남긴다. `fileIds`: 먼저 올린 내 파일들.
    @Schema(description = "메시지 전송 요청")
    public record PostMessageRequest(
            @Schema(description = "메시지 본문") String text,
            @Schema(description = "답장 대상 메시지 ID") String replyTo,
            @Schema(description = "스레드 메시지를 함께 보낼 대화방 ID") String alsoTo,
            @Schema(description = "첨부할 파일 ID 목록") List<String> fileIds
    ) {
    }

    @Schema(description = "메시지 공유 요청")
    public record ShareRequest(
            @Schema(description = "공유할 대상 대화방 ID") String to
    ) {
    }

    @Schema(description = "메시지 연결 노드 교체 요청")
    public record LinksRequest(
            @Schema(description = "연결할 노드 ID 목록 (빈 배열이면 전체 해제)") List<String> nodeIds
    ) {
    }

    @Schema(description = "대화방 응답")
    public record ChannelResponse(String id, String type, String spaceId, String name, String nodeId,
                                  boolean closed, List<String> memberIds, int unread, boolean muted,
                                  boolean hidden) {

        public static ChannelResponse from(ChannelView view) {
            return new ChannelResponse(view.id().value(), view.type().name(),
                    view.spaceId() == null ? null : view.spaceId().value(), view.name(),
                    view.nodeId() == null ? null : view.nodeId().value(), view.closed(),
                    view.memberIds().stream().map(UserId::value).toList(), view.unread(), view.muted(),
                    view.hidden());
        }
    }

    /// 새로 만들면 201, 이미 있던 방(나와의 대화·DM·스레드)이면 200 (`created: false`)
    @Schema(description = "대화방 열기 응답")
    public record OpenedResponse(
            ChannelResponse channel,
            @Schema(description = "새로 생성되었는지 여부") boolean created
    ) {
    }

    @Schema(description = "공유 원본 메시지 정보")
    public record SharedFromResponse(String channelId, String messageId, String userId, Instant at) {

        static SharedFromResponse from(SharedFrom from) {
            return from == null ? null : new SharedFromResponse(from.channelId().value(),
                    from.messageId().value(), from.userId().value(), from.at());
        }
    }

    /// `kind`: USER(사람이 쓴 글) · SYSTEM(서버가 남긴 한 줄, `systemType` = 세부 종류).
    /// `userId`는 쓴 사람이고, 시스템 메시지면 그 일을 한 사람이다 (예전 시스템 메시지는 null일 수 있다).
    /// 삭제된 메시지(`deleted`)는 `text`·`files`가 비어 있다.
    /// `replyToDeleted`·`sharedFromDeleted`는 원글이 삭제되었는지다. `readBy`는 읽은 사람 수.
    @Schema(description = "메시지 응답 (kind가 SYSTEM이면 시스템 메시지, systemType은 그 세부 종류)")
    public record MessageResponse(String id, String channelId, String userId, String kind, String systemType,
                                  Instant at, String text,
                                  List<FileRef> files, String replyTo, boolean replyToDeleted,
                                  String fromThreadNodeId, SharedFromResponse sharedFrom,
                                  boolean sharedFromDeleted, List<String> linkedNodeIds, int readBy,
                                  boolean deleted) {

        public static MessageResponse from(MessageView view) {
            return new MessageResponse(view.id().value(), view.channelId().value(),
                    view.authorId() == null ? null : view.authorId().value(), view.kind().name(),
                    view.systemType() == null ? null : view.systemType().name(), view.at(), view.body(),
                    view.files().stream().map(FileRef::from).toList(),
                    view.replyTo() == null ? null : view.replyTo().value(), view.replyToDeleted(),
                    view.fromThreadNodeId() == null ? null : view.fromThreadNodeId().value(),
                    SharedFromResponse.from(view.sharedFrom()), view.sharedFromDeleted(),
                    view.linkedNodeIds().stream().map(NodeId::value).toList(), view.readBy(), view.deleted());
        }
    }

    /// 메시지 한 쪽. `messages`는 오래된 순이고, `hasNext`가 true면 더 오래된 메시지가 있다
    /// (그 쪽의 첫 메시지 ID를 `before`로 다음 쪽을 읽는다).
    @Schema(description = "메시지 페이지 응답")
    public record MessagePageResponse(
            List<MessageResponse> messages,
            @Schema(description = "더 오래된 메시지가 있는지 여부") boolean hasNext
    ) {

        static MessagePageResponse from(Slice<MessageView> slice) {
            return new MessagePageResponse(slice.getContent().stream().map(MessageResponse::from).toList(),
                    slice.hasNext());
        }
    }
}
