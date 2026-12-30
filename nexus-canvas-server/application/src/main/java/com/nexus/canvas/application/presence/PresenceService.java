package com.nexus.canvas.application.presence;

import com.nexus.canvas.application.realtime.RealtimeEvent;
import com.nexus.canvas.application.realtime.RealtimePublisher;
import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceMember;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 노드 접속 표시 유스케이스. 누가 어느 노드를 옮기거나 편집하는 중인지 스페이스 멤버에게 알린다.
/// **표시만 한다.** 같은 노드를 동시에 고치는 것을 막지 않는다 (충돌은 노드 쓰기 쪽이 푼다).
///
/// - 시작과 하트비트는 같은 요청이다 (`start`). 새로 생겼거나 모드가 바뀐 때만 알리고, 갱신은 조용히 만료만 늘린다.
/// - 끝(`stop`), 연결 끊김(`disconnect`), 만료(`expire`)는 `active=false`로 알린다.
/// - 보낸 사람의 다른 탭에도 간다. 쓰기 권한은 스페이스 멤버면 되고, 보관된 스페이스도 보는 것은 막지 않는다.
@Service
@Transactional(readOnly = true)
public class PresenceService {
    private final PresenceStore store;
    private final NodeRepository nodeRepository;
    private final SpaceAccess access;
    private final RealtimePublisher publisher;
    private final Clock clock;
    private final Duration ttl;

    public PresenceService(PresenceStore store, NodeRepository nodeRepository, SpaceAccess access,
                           RealtimePublisher publisher, Clock clock,
                           @Value("${nexus.presence.ttl:30s}") Duration ttl) {
        this.store = store;
        this.nodeRepository = nodeRepository;
        this.access = access;
        this.publisher = publisher;
        this.clock = clock;
        this.ttl = ttl;
    }

    /// 시작 또는 하트비트. 노드가 그 스페이스의 것이 아니면 400, 멤버가 아니면 403.
    public void start(UserId user, String sessionId, SpaceId spaceId, NodeId nodeId, PresenceMode mode) {
        Guard.required(mode, "모드가 필요합니다");
        Space space = access.requireMember(spaceId, user);
        SpaceId nodeSpace = nodeRepository.findSpaceId(nodeId)
                .orElseThrow(() -> new DomainException.NotFound("노드를 찾을 수 없습니다"));
        Guard.check(nodeSpace.equals(spaceId), "이 스페이스의 노드가 아닙니다");
        Presence presence = new Presence(spaceId, nodeId, user, mode, sessionId, clock.instant().plus(ttl));
        boolean changed = store.put(presence).map(before -> before.mode() != mode).orElse(true);
        if (changed) {
            publish(space, presence, true);
        }
    }

    /// 끝. 표시가 없었으면 아무것도 하지 않는다.
    public void stop(UserId user, SpaceId spaceId, NodeId nodeId) {
        Space space = access.requireMember(spaceId, user);
        store.remove(spaceId, nodeId, user).ifPresent(presence -> publish(space, presence, false));
    }

    /// 지금 표시 중인 것 (새로 접속한 화면이 처음 한 번 읽는다). 스페이스 멤버만.
    public List<Presence> snapshot(UserId viewer, SpaceId spaceId) {
        access.requireMember(spaceId, viewer);
        return store.findBySpace(spaceId, clock.instant());
    }

    /// 연결이 끊겼다: 그 연결이 남긴 표시를 지우고 알린다.
    public void disconnect(String sessionId) {
        store.removeBySession(sessionId).forEach(this::notifyEnded);
    }

    /// 만료된 표시를 지우고 알린다 (주기적으로 부른다).
    public void expire() {
        store.removeExpired(clock.instant()).forEach(this::notifyEnded);
    }

    private void notifyEnded(Presence presence) {
        try {
            publish(access.load(presence.spaceId()), presence, false);
        } catch (DomainException.NotFound e) {
            // 스페이스가 사라졌으면 알릴 사람이 없다
        }
    }

    private void publish(Space space, Presence presence, boolean active) {
        List<UserId> members = space.getMembers().stream().map(SpaceMember::getUserId).toList();
        publisher.sendToUsers(members, new RealtimeEvent.NodePresence(presence.spaceId(), presence.nodeId(),
                presence.userId(), presence.mode(), active));
    }
}
