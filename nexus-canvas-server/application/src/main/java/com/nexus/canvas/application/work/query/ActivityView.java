package com.nexus.canvas.application.work.query;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.messaging.NodeRefKind;
import com.nexus.canvas.domain.work.NodeId;
import java.time.Instant;

/// 노드 활동 한 줄. 저장된 시스템 기록·댓글과, 조회 때 만든 "대화" 항목(이 노드를 언급·연결한 메시지)을 합친다.
/// - actorId가 null이면 시스템이 남긴 것이다.
/// - 대화 항목(CHAT)은 messageId·channelId·how가 채워진다 (how = MENTION·THREAD·LINK·ATTACH·ORIGIN).
public record ActivityView(
        String id,
        NodeId nodeId,
        UserId actorId,
        Instant at,
        Type type,
        String text,
        MessageId messageId,
        ChannelId channelId,
        NodeRefKind how) {

    public enum Type {
        SYSTEM,
        COMMENT,
        CHAT
    }
}
