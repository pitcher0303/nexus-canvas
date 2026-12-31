package com.nexus.canvas.application.messaging;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.work.NodeId;

/// 사용자가 방을 읽었다 ([ChannelService#markRead]). 알림 쪽이 받아 이 방(스레드면 그 노드)을 가리키는
/// 안 읽은 알림을 읽음으로 바꾼다 (`NotificationListener`). 같은 트랜잭션에서 처리한다.
///
/// - nodeId: 스레드면 그 노드, 아니면 null
public record ChannelRead(UserId reader, ChannelId channelId, NodeId nodeId) {
}
