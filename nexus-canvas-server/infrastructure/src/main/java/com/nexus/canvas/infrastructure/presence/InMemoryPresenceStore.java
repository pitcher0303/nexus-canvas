package com.nexus.canvas.infrastructure.presence;

import com.nexus.canvas.application.presence.Presence;
import com.nexus.canvas.application.presence.PresenceStore;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Predicate;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/// 접속 표시를 서버 메모리에 둔다 (서버 한 대 기준, 재시작하면 사라진다).
/// 여러 대로 늘릴 때는 `nexus.presence.store=redis`인 Redis 구현을 추가하고 이 구현은 끈다.
@Component
@ConditionalOnProperty(name = "nexus.presence.store", havingValue = "memory", matchIfMissing = true)
class InMemoryPresenceStore implements PresenceStore {

    private record Key(SpaceId spaceId, NodeId nodeId, UserId userId) {
        static Key of(Presence presence) {
            return new Key(presence.spaceId(), presence.nodeId(), presence.userId());
        }
    }

    private final Map<Key, Presence> entries = new ConcurrentHashMap<>();

    @Override
    public Optional<Presence> put(Presence presence) {
        return Optional.ofNullable(entries.put(Key.of(presence), presence));
    }

    @Override
    public Optional<Presence> remove(SpaceId spaceId, NodeId nodeId, UserId userId) {
        return Optional.ofNullable(entries.remove(new Key(spaceId, nodeId, userId)));
    }

    @Override
    public List<Presence> removeBySession(String sessionId) {
        return removeIf(presence -> presence.sessionId().equals(sessionId));
    }

    @Override
    public List<Presence> findBySpace(SpaceId spaceId, Instant now) {
        return entries.values().stream()
                .filter(presence -> presence.spaceId().equals(spaceId) && presence.expiresAt().isAfter(now))
                .toList();
    }

    @Override
    public List<Presence> removeExpired(Instant now) {
        return removeIf(presence -> !presence.expiresAt().isAfter(now));
    }

    private List<Presence> removeIf(Predicate<Presence> condition) {
        List<Presence> removed = new ArrayList<>();
        entries.forEach((key, presence) -> {
            if (condition.test(presence) && entries.remove(key, presence)) {
                removed.add(presence);
            }
        });
        return removed;
    }
}
