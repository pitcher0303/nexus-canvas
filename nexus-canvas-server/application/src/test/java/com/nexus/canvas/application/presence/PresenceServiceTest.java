package com.nexus.canvas.application.presence;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexus.canvas.application.realtime.RealtimeEvent;
import com.nexus.canvas.application.realtime.RealtimePublisher;
import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/// 접속 표시 서비스: 권한과 "바뀔 때만 알린다"를 확인한다 (저장소·알림은 가짜).
class PresenceServiceTest {
    private final UserId member = new UserId("u1");
    private final UserId outsider = new UserId("u9");
    private final NodeId node = new NodeId("n1");

    private final PresenceStore store = mock(PresenceStore.class);
    private final NodeRepository nodeRepository = mock(NodeRepository.class);
    private final RealtimePublisher publisher = mock(RealtimePublisher.class);
    private Space space;
    private PresenceService service;

    @BeforeEach
    void setUp() {
        space = Space.create(new SpaceKey("NX"), "넥서스", "", member, Instant.EPOCH);
        SpaceRepository spaceRepository = mock(SpaceRepository.class);
        when(spaceRepository.findById(space.getId())).thenReturn(Optional.of(space));
        when(nodeRepository.findSpaceId(node)).thenReturn(Optional.of(space.getId()));
        when(store.put(any())).thenReturn(Optional.empty());

        service = new PresenceService(store, nodeRepository,
                new SpaceAccess(spaceRepository, mock(UserRepository.class)), publisher,
                Clock.fixed(Instant.EPOCH, ZoneOffset.UTC), Duration.ofSeconds(30));
    }

    @Test
    void 멤버가_아니면_표시할_수_없다() {
        assertThatThrownBy(() -> service.start(outsider, "s1", space.getId(), node, PresenceMode.MOVE))
                .isInstanceOf(DomainException.Forbidden.class);
        verify(store, never()).put(any());
    }

    @Test
    void 이_스페이스의_노드가_아니면_표시할_수_없다() {
        when(nodeRepository.findSpaceId(node)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.start(member, "s1", space.getId(), node, PresenceMode.EDIT))
                .isInstanceOf(DomainException.NotFound.class);
    }

    @Test
    void 처음_시작하면_알리고_같은_모드_하트비트는_알리지_않는다() {
        service.start(member, "s1", space.getId(), node, PresenceMode.MOVE);
        when(store.put(any())).thenReturn(Optional.of(presence(PresenceMode.MOVE)));
        service.start(member, "s1", space.getId(), node, PresenceMode.MOVE);

        verify(publisher, times(1)).sendToUsers(any(), any(RealtimeEvent.NodePresence.class));
    }

    @Test
    void 모드가_바뀌면_다시_알린다() {
        service.start(member, "s1", space.getId(), node, PresenceMode.MOVE);
        when(store.put(any())).thenReturn(Optional.of(presence(PresenceMode.MOVE)));
        service.start(member, "s1", space.getId(), node, PresenceMode.EDIT);

        verify(publisher, times(2)).sendToUsers(any(), any(RealtimeEvent.NodePresence.class));
    }

    @Test
    void 만료된_표시는_끝났다고_알린다() {
        when(store.removeExpired(any())).thenReturn(List.of(presence(PresenceMode.EDIT)));

        service.expire();

        verify(publisher).sendToUsers(any(), any(RealtimeEvent.NodePresence.class));
    }

    private Presence presence(PresenceMode mode) {
        return new Presence(space.getId(), node, member, mode, "s1", Instant.EPOCH.plusSeconds(30));
    }
}
