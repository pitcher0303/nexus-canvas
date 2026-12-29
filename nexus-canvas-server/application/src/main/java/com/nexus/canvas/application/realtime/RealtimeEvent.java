package com.nexus.canvas.application.realtime;

import com.nexus.canvas.application.messaging.query.ChannelView;
import com.nexus.canvas.application.messaging.query.MessageView;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.MessageId;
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
}
