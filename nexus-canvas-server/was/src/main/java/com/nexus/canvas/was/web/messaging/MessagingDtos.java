package com.nexus.canvas.was.web.messaging;

import com.nexus.canvas.application.file.FileView;
import com.nexus.canvas.application.messaging.query.ChannelView;
import com.nexus.canvas.application.messaging.query.MessageView;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.SharedFrom;
import com.nexus.canvas.domain.work.NodeId;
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
    public record OpenChannelRequest(String type, String name, List<String> memberIds, String spaceId) {
    }

    /// 보낸 필드만 바꾼다 (null은 바꾸지 않음). `name`은 GROUP·CHANNEL만, `muted`·`hidden`은 나만의 값이다.
    public record UpdateChannelRequest(String name, Boolean muted, Boolean hidden) {
    }

    public record MembersRequest(List<String> memberIds) {
    }

    public record ClosedRequest(Boolean closed) {
    }

    /// `alsoTo`: 스레드에서 보낸 글을 그 방에도 같은 글로 한 번 더 남긴다. `fileIds`: 먼저 올린 내 파일들.
    public record PostMessageRequest(String text, String replyTo, String alsoTo, List<String> fileIds) {
    }

    public record ShareRequest(String to) {
    }

    public record LinksRequest(List<String> nodeIds) {
    }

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
    public record OpenedResponse(ChannelResponse channel, boolean created) {
    }

    public record FileRefResponse(String id, String name, long size, String mime, boolean hasThumbnail) {

        static FileRefResponse from(FileView view) {
            return new FileRefResponse(view.id().value(), view.name(), view.size(), view.mime(),
                    view.hasThumbnail());
        }
    }

    public record SharedFromResponse(String channelId, String messageId, String userId, Instant at) {

        static SharedFromResponse from(SharedFrom from) {
            return from == null ? null : new SharedFromResponse(from.channelId().value(),
                    from.messageId().value(), from.userId().value(), from.at());
        }
    }

    /// `userId`가 null이면 시스템 메시지다. 삭제된 메시지(`deleted`)는 `text`·`files`가 비어 있다.
    /// `replyToDeleted`·`sharedFromDeleted`는 원글이 삭제되었는지다. `readBy`는 읽은 사람 수.
    public record MessageResponse(String id, String channelId, String userId, Instant at, String text,
                                  List<FileRefResponse> files, String replyTo, boolean replyToDeleted,
                                  String fromThreadNodeId, SharedFromResponse sharedFrom,
                                  boolean sharedFromDeleted, List<String> linkedNodeIds, int readBy,
                                  boolean deleted) {

        public static MessageResponse from(MessageView view) {
            return new MessageResponse(view.id().value(), view.channelId().value(),
                    view.authorId() == null ? null : view.authorId().value(), view.at(), view.body(),
                    view.files().stream().map(FileRefResponse::from).toList(),
                    view.replyTo() == null ? null : view.replyTo().value(), view.replyToDeleted(),
                    view.fromThreadNodeId() == null ? null : view.fromThreadNodeId().value(),
                    SharedFromResponse.from(view.sharedFrom()), view.sharedFromDeleted(),
                    view.linkedNodeIds().stream().map(NodeId::value).toList(), view.readBy(), view.deleted());
        }
    }

    /// 메시지 한 쪽. `messages`는 오래된 순이고, `hasNext`가 true면 더 오래된 메시지가 있다
    /// (그 쪽의 첫 메시지 ID를 `before`로 다음 쪽을 읽는다).
    public record MessagePageResponse(List<MessageResponse> messages, boolean hasNext) {

        static MessagePageResponse from(Slice<MessageView> slice) {
            return new MessagePageResponse(slice.getContent().stream().map(MessageResponse::from).toList(),
                    slice.hasNext());
        }
    }
}
