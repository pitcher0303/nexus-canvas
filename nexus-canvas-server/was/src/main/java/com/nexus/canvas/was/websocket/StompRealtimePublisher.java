package com.nexus.canvas.was.websocket;

import com.nexus.canvas.application.realtime.RealtimeEvent;
import com.nexus.canvas.application.realtime.RealtimePublisher;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.was.web.messaging.MessagingDtos.ChannelResponse;
import com.nexus.canvas.was.web.messaging.MessagingDtos.MessageResponse;
import com.nexus.canvas.was.web.notification.NotificationDtos.NotificationResponse;
import com.nexus.canvas.was.web.work.NodeDtos.NodeResponse;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

/// 실시간 알림을 STOMP로 보낸다. 사용자마다 `/user/queue/events` 하나로 `{ type, payload }`를 보낸다.
/// payload는 REST 응답과 같은 DTO 모양이다. 받는 사람이 접속해 있지 않으면 버려진다.
///
/// | type | payload |
/// |---|---|
/// | `message.created` | `{ message, unread }` (unread = 받는 사람의 그 방 안 읽은 수) |
/// | `message.deleted` | `{ messageId, channelId }` |
/// | `message.linked` | `{ messageId, channelId, linkedNodeIds }` |
/// | `channel.updated` | 방 (받는 사람 기준) |
/// | `channel.removed` | `{ channelId }` (내가 나가거나 내보내진 방) |
/// | `node.changed` | `{ spaceId, actorId, nodes }` (바뀐 노드 전부, 삭제된 노드는 `deleted: true`) |
/// | `node.presence` | `{ spaceId, nodeId, userId, mode, active }` (누가 노드를 옮기거나 편집하는 중) |
/// | `notification.created` | `{ notification, signal }` (signal = 소리·팝업을 보내도 된다) |
@Component
@RequiredArgsConstructor
public class StompRealtimePublisher implements RealtimePublisher {
    private final SimpMessagingTemplate template;

    public record Envelope(String type, Object payload) {
    }

    public record MessageCreatedPayload(MessageResponse message, int unread) {
    }

    public record MessageDeletedPayload(String messageId, String channelId) {
    }

    public record MessageLinkedPayload(String messageId, String channelId, List<String> linkedNodeIds) {
    }

    public record ChannelRemovedPayload(String channelId) {
    }

    public record NodeChangedPayload(String spaceId, String actorId, List<NodeResponse> nodes) {
    }

    public record NodePresencePayload(String spaceId, String nodeId, String userId, String mode, boolean active) {
    }

    public record NotificationCreatedPayload(NotificationResponse notification, boolean signal) {
    }

    @Override
    public void sendToUser(UserId user, RealtimeEvent event) {
        template.convertAndSendToUser(user.value(), WebSocketConfiguration.USER_EVENTS, envelope(event));
    }

    private Envelope envelope(RealtimeEvent event) {
        return switch (event) {
            case RealtimeEvent.MessageCreated created -> new Envelope("message.created",
                    new MessageCreatedPayload(MessageResponse.from(created.message()), created.unread()));
            case RealtimeEvent.MessageDeleted deleted -> new Envelope("message.deleted",
                    new MessageDeletedPayload(deleted.messageId().value(), deleted.channelId().value()));
            case RealtimeEvent.MessageLinked linked -> new Envelope("message.linked",
                    new MessageLinkedPayload(linked.messageId().value(), linked.channelId().value(),
                            linked.linkedNodeIds().stream().map(NodeId::value).toList()));
            case RealtimeEvent.ChannelUpdated updated -> new Envelope("channel.updated",
                    ChannelResponse.from(updated.channel()));
            case RealtimeEvent.ChannelRemoved removed -> new Envelope("channel.removed",
                    new ChannelRemovedPayload(removed.channelId().value()));
            case RealtimeEvent.NodeChanged changed -> new Envelope("node.changed",
                    new NodeChangedPayload(changed.spaceId().value(),
                            changed.actorId() == null ? null : changed.actorId().value(),
                            NodeResponse.from(changed.nodes())));
            case RealtimeEvent.NodePresence presence -> new Envelope("node.presence",
                    new NodePresencePayload(presence.spaceId().value(), presence.nodeId().value(),
                            presence.userId().value(), presence.mode().name(), presence.active()));
            case RealtimeEvent.NotificationCreated created -> new Envelope("notification.created",
                    new NotificationCreatedPayload(NotificationResponse.from(created.notification()), created.signal()));
        };
    }
}
