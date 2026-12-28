package com.nexus.canvas.application.messaging.query;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.ChannelType;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import java.util.List;

/// 대화 목록의 방 한 줄. unread·muted·hidden은 "나"의 멤버 값이다.
/// THREAD의 name은 저장하지 않고 노드 제목으로 채운다. 숨긴 방도 hidden = true로 함께 돌려준다.
public record ChannelView(
        ChannelId id,
        ChannelType type,
        SpaceId spaceId,
        String name,
        NodeId nodeId,
        boolean closed,
        List<UserId> memberIds,
        int unread,
        boolean muted,
        boolean hidden) {
}
