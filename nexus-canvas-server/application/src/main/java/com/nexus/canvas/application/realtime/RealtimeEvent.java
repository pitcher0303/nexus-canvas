package com.nexus.canvas.application.realtime;

import com.nexus.canvas.application.messaging.query.ChannelView;
import com.nexus.canvas.application.messaging.query.MessageView;
import com.nexus.canvas.application.notification.NotificationView;
import com.nexus.canvas.application.presence.PresenceMode;
import com.nexus.canvas.application.work.NodeView;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import java.util.List;

/// 클라이언트에 실시간으로 알려 주는 일. 서버는 **알려 주기만** 하고 쓰기는 REST로 한다.
/// 받는 사람마다 값이 다를 수 있어(내 unread 등) 사용자별로 보낸다 ([RealtimePublisher#sendToUsers]).
/// 전달 방식(STOMP)과 JSON 모양은 `was`가 정한다. 여기는 무엇을 알릴지만 안다.
///
/// - MessageCreated: 새 메시지와 그 방의 **받는 사람의** 안 읽은 수
/// - MessageDeleted: 메시지가 삭제됨 (목록에서 뺀다)
/// - MessageLinked: 메시지의 "기존 노드에 연결"이 바뀜
/// - ChannelUpdated: 방의 이름·멤버·종료 상태가 바뀜, 또는 새로 생김 (받는 사람의 muted·hidden·unread 포함)
/// - ChannelRemoved: 내가 방에서 나가거나 내보내짐 (목록에서 뺀다. 다른 탭도 알 수 있다)
/// - NodeChanged: 한 스페이스에서 바뀐 노드 전부 (삭제된 노드는 `deleted`). 캐시에 합친다
/// - NodePresence: 누가 어느 노드를 옮기거나 편집하는 중인지 (표시만)
/// - NotificationCreated: 내 알림함에 새 알림 (소리·팝업 신호 포함)
public sealed interface RealtimeEvent {

    record MessageCreated(MessageView message, int unread) implements RealtimeEvent {
    }

    record MessageDeleted(MessageId messageId, ChannelId channelId) implements RealtimeEvent {
    }

    record MessageLinked(MessageId messageId, ChannelId channelId, List<NodeId> linkedNodeIds)
            implements RealtimeEvent {
    }

    record ChannelUpdated(ChannelView channel) implements RealtimeEvent {
    }

    record ChannelRemoved(ChannelId channelId) implements RealtimeEvent {
    }

    /// `actorId`는 바꾼 사람 (사람이 아니면 null)
    record NodeChanged(SpaceId spaceId, UserId actorId, List<NodeView> nodes) implements RealtimeEvent {
    }

    /// 누군가 노드를 옮기거나 편집하는 중이다 (`active` false면 끝났다). 표시용이고 서버는 막지 않는다.
    record NodePresence(SpaceId spaceId, NodeId nodeId, UserId userId, PresenceMode mode, boolean active)
            implements RealtimeEvent {
    }

    /// 내 알림함에 새 알림이 생김. `signal`이 true면 소리·팝업(브라우저 알림)도 보내도 된다
    /// (알림 설정의 browser가 켜져 있고 방해 금지 시간이 아닐 때).
    record NotificationCreated(NotificationView notification, boolean signal) implements RealtimeEvent {
    }
}
