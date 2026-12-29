package com.nexus.canvas.application.work;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.work.NodeActivityRepository;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;

/// 서비스가 맡은 권한·보관 검사만 확인한다 (트리 규칙은 `NodeTree`가 맡는다).
class NodeCommandServiceTest {
    private final UserId member = new UserId("u1");
    private final UserId outsider = new UserId("u9");

    private final SpaceRepository spaceRepository = mock(SpaceRepository.class);
    private final NodeRepository nodeRepository = mock(NodeRepository.class);
    private NodeCommandService service;
    private Space space;

    @BeforeEach
    void setUp() {
        space = Space.create(new SpaceKey("NX"), "넥서스", "", member, Instant.EPOCH);
        when(spaceRepository.findById(space.getId())).thenReturn(Optional.of(space));
        UserRepository userRepository = mock(UserRepository.class);
        when(userRepository.findById(any())).thenReturn(Optional.empty());

        service = new NodeCommandService(nodeRepository, mock(NodeActivityRepository.class), userRepository,
                new SpaceAccess(spaceRepository, userRepository), mock(ApplicationEventPublisher.class),
                Clock.fixed(Instant.EPOCH, ZoneOffset.UTC));
    }

    private NodeCommandService.CreateNode createCommand() {
        return new NodeCommandService.CreateNode(space.getId(), null, "첫 노드", "", member, null,
                null, null, null, true);
    }

    @Test
    void 멤버가_아니면_노드를_만들_수_없다() {
        assertThatThrownBy(() -> service.create(outsider, createCommand()))
                .isInstanceOf(DomainException.Forbidden.class);
    }

    @Test
    void 보관된_스페이스에는_노드를_만들_수_없다() {
        space.archive(Instant.EPOCH);

        assertThatThrownBy(() -> service.create(member, createCommand()))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 없는_노드는_고칠_수_없다() {
        when(nodeRepository.findById(any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.delete(member, new NodeId("missing")))
                .isInstanceOf(DomainException.NotFound.class);
    }
}
