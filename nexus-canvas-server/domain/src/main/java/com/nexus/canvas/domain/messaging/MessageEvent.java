package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.DomainEvent;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.work.NodeId;
import java.time.Instant;
import java.util.Set;

/// 메시지에서 일어난 일. [Message]가 기록하고 저장할 때 Spring Data가 발행한다.
///
/// - Posted: 메시지가 올라옴. 본문에서 뽑은 멘션·노드 언급을 담는다 (색인, 알림)
/// - Deleted: 메시지가 삭제됨 (색인 정리)
/// - LinksReplaced: "기존 노드에 연결"이 바뀜 (색인)
public sealed interface MessageEvent extends DomainEvent {

    MessageId messageId();

    ChannelId channelId();

    record Posted(MessageId messageId, ChannelId channelId, UserId author, Set<UserId> mentions,
                  Set<NodeId> nodeRefs, boolean hasFiles, Instant occurredAt) implements MessageEvent {
    }

    record Deleted(MessageId messageId, ChannelId channelId, UserId actor, Instant occurredAt)
            implements MessageEvent {
    }

    record LinksReplaced(MessageId messageId, ChannelId channelId, Set<NodeId> nodeIds, UserId actor,
                         Instant occurredAt) implements MessageEvent {
    }
}
