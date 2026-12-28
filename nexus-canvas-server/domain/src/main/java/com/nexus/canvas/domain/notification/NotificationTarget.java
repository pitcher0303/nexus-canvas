package com.nexus.canvas.domain.notification;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.work.NodeId;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

/// 알림을 누르면 가는 곳. 다른 컨텍스트의 것이라 ID 문자열로만 가진다.
///
/// - ROOM: id = 방(`ChannelId`)
/// - THREAD: id = 스레드가 달린 노드(`NodeId`). 스레드는 노드로 찾는다.
/// - NODE: id = 노드(`NodeId`)
@Embeddable
public record NotificationTarget(
        @Enumerated(EnumType.STRING) @Column(name = "target_kind", nullable = false) Kind kind,
        @Column(name = "target_id", nullable = false) String id) {

    public enum Kind {
        ROOM,
        THREAD,
        NODE
    }

    public NotificationTarget {
        Guard.required(kind, "알림 대상 종류가 필요합니다");
        id = Guard.text(id, "알림 대상이 필요합니다");
    }

    public static NotificationTarget room(ChannelId channelId) {
        return new NotificationTarget(Kind.ROOM, channelId.value());
    }

    public static NotificationTarget thread(NodeId nodeId) {
        return new NotificationTarget(Kind.THREAD, nodeId.value());
    }

    public static NotificationTarget node(NodeId nodeId) {
        return new NotificationTarget(Kind.NODE, nodeId.value());
    }
}
