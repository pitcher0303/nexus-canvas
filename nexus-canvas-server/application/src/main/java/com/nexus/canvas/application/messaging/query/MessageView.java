package com.nexus.canvas.application.messaging.query;

import com.nexus.canvas.application.file.FileView;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.messaging.MessageKind;
import com.nexus.canvas.domain.messaging.SharedFrom;
import com.nexus.canvas.domain.messaging.SystemMessageType;
import com.nexus.canvas.domain.work.NodeId;
import java.time.Instant;
import java.util.List;

/// 메시지 목록의 한 줄.
/// - kind가 SYSTEM이면 시스템 메시지다 (systemType = 세부 종류). authorId는 쓴 사람이고, 시스템 메시지면
///   그 일을 한 사람이다 (예전 시스템 메시지는 null일 수 있다).
/// - 삭제된 메시지(deleted = true)는 body와 files를 비워서 돌려준다 ("삭제된 메시지"로 보인다).
/// - `replyToDeleted`·`sharedFromDeleted`는 답장·공유 원글이 삭제되었는지다 (원글이 다른 페이지·방에 있어도 표시할 수 있게).
/// - readBy는 저장하지 않고 방 멤버의 lastReadAt으로 센 값이다.
public record MessageView(
        MessageId id,
        ChannelId channelId,
        UserId authorId,
        MessageKind kind,
        SystemMessageType systemType,
        Instant at,
        String body,
        List<FileView> files,
        MessageId replyTo,
        boolean replyToDeleted,
        NodeId fromThreadNodeId,
        SharedFrom sharedFrom,
        boolean sharedFromDeleted,
        List<NodeId> linkedNodeIds,
        int readBy,
        boolean deleted) {
}
