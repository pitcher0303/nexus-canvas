package com.nexus.canvas.domain.messaging;

import java.util.Collection;

/// 메시지 색인(MessageNodeRef, MessageMention) 저장소 (구현은 infrastructure).
/// 색인은 메시지에서 다시 만들 수 있는 값이라 통째로 바꾼다.
public interface MessageIndexRepository {

    /// 메시지의 노드 연결 색인을 통째로 바꾼다.
    void replaceNodeRefs(MessageId messageId, Collection<MessageNodeRef> refs);

    /// 메시지의 멘션 색인을 통째로 바꾼다.
    void replaceMentions(MessageId messageId, Collection<MessageMention> mentions);

    /// 메시지의 색인을 모두 뺀다 (메시지를 지웠을 때).
    void deleteByMessage(MessageId messageId);
}
