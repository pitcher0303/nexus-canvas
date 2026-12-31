package com.nexus.canvas.application.work;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.work.NodeId;
import java.time.Instant;

/// 메시지로 노드를 만들었다 (채팅의 "이 메시지로 노드 만들기", `CreateNode.originMessageId`).
/// 대화방 쪽이 받아 그 메시지가 있는 방에 "… 메시지로 NX-11 노드를 만들었습니다" 시스템 메시지를 남긴다.
/// 노드를 만든 트랜잭션 안에서 발행한다 (BEFORE_COMMIT으로 받는다).
///
/// - nodeKey: 표시 키 (`NX-11`)
public record NodeCreatedFromMessage(NodeId nodeId, String nodeKey, MessageId messageId, UserId actor, Instant at) {
}
