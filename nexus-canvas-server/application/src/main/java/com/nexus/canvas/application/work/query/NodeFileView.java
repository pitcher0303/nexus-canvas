package com.nexus.canvas.application.work.query;

import com.nexus.canvas.application.file.FileView;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.MessageId;
import java.time.Instant;

/// 노드 첨부 목록의 한 줄. 출처가 NODE면 노드에 직접 올린 파일이고, CHAT이면 이 노드를 언급·연결한
/// 메시지(또는 그 노드의 스레드 메시지)에 붙은 파일이다 (그때만 messageId·channelId가 있다).
/// 대화 파일 중 노드에서 뺀 것(NodeFileHidden)은 포함하지 않는다.
public record NodeFileView(
        FileView file,
        UserId userId,
        Instant at,
        Source source,
        MessageId messageId,
        ChannelId channelId) {

    public enum Source {
        NODE,
        CHAT
    }
}
