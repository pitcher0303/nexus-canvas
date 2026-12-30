package com.nexus.canvas.application.presence;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import java.time.Instant;

/// 누가 어느 노드를 옮기거나 편집하는 중인지 (한 사람이 한 노드에 하나).
/// `sessionId`는 STOMP 연결이다. 연결이 끊기면 그 연결이 남긴 표시를 지운다.
/// `expiresAt`까지 하트비트가 없으면 만료된다 (창을 닫지 못하고 사라진 경우 대비).
public record Presence(SpaceId spaceId, NodeId nodeId, UserId userId, PresenceMode mode, String sessionId,
                       Instant expiresAt) {

    public Presence renewed(Instant expiresAt) {
        return new Presence(spaceId, nodeId, userId, mode, sessionId, expiresAt);
    }
}
