package com.nexus.canvas.application.work;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeActivityRepository;
import com.nexus.canvas.domain.work.NodeDraft;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import com.nexus.canvas.domain.work.NodeGraph;
import com.nexus.canvas.domain.work.NodeGraph.Near;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.springframework.context.ApplicationEventPublisher;

/// 서비스가 맡은 권한·보관 검사만 확인한다 (트리 규칙은 `NodeTree`가 맡는다).
class NodeCommandServiceTest {
    private final UserId member = new UserId("u1");
    private final UserId outsider = new UserId("u9");

    private final ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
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
                new SpaceAccess(spaceRepository, userRepository), events,
                Clock.fixed(Instant.EPOCH, ZoneOffset.UTC));
    }

    private Node nodeAfter(List<Node> existing, int number) {
        NodeDraft draft = new NodeDraft(space.getId(), null, "노드" + number, "",
                space.firstStage().orElseThrow().getId(), member, null, null, null);
        Near near = existing.isEmpty() ? null : new Near(existing.getLast().getId(), true);
        Node node = NodeGraph.create(space, existing, draft, number, near, member, Instant.EPOCH)
                .created().getFirst();
        existing.add(node);
        return node;
    }

    private void stubNodes(List<Node> nodes) {
        for (Node node : nodes) {
            when(nodeRepository.findSpaceId(node.getId())).thenReturn(Optional.of(space.getId()));
            when(nodeRepository.findById(node.getId())).thenReturn(Optional.of(node));
        }
        when(nodeRepository.findAllActiveBySpace(space.getId())).thenReturn(nodes);
    }

    private NodeCommandService.CreateNode createCommand() {
        return new NodeCommandService.CreateNode(space.getId(), null, "첫 노드", "", member, null,
                null, null, null, true, null);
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

    @Test
    void 노드를_옮기면_옮긴_노드의_순서_키_하나만_바뀐다() {
        List<Node> nodes = new ArrayList<>();
        Node first = nodeAfter(nodes, 1);
        Node second = nodeAfter(nodes, 2);
        Node third = nodeAfter(nodes, 3);
        stubNodes(nodes);

        NodeChanges changes = service.move(member, third.getId(), first.getId(), false);

        assertThat(first.getRank()).isEqualTo("i");
        assertThat(second.getRank()).isEqualTo("r");
        assertThat(changes.updated()).hasSize(1);
        assertThat(changes.updated().getFirst().id()).isEqualTo(third.getId());
        assertThat(third.getRank()).isEqualTo("9");
    }

    @Test
    void 노드를_쓸_때는_스페이스를_잠근_뒤에_노드를_읽는다() {
        List<Node> nodes = new ArrayList<>();
        Node only = nodeAfter(nodes, 1);
        stubNodes(nodes);

        service.update(member, only.getId(), new NodeCommandService.UpdateNode("새 제목", null, null, false, null, null));

        InOrder order = inOrder(nodeRepository);
        order.verify(nodeRepository).lockSequence(space.getId());
        order.verify(nodeRepository).findById(only.getId());
    }

    @Test
    void 노드를_쓰면_커밋_뒤_알릴_NodesChanged를_발행한다() {
        List<Node> nodes = new ArrayList<>();
        Node only = nodeAfter(nodes, 1);
        stubNodes(nodes);

        service.update(member, only.getId(), new NodeCommandService.UpdateNode("새 제목", null, null, false, null, null));

        ArgumentCaptor<Object> published = ArgumentCaptor.forClass(Object.class);
        verify(events, atLeastOnce()).publishEvent(published.capture());
        assertThat(published.getAllValues()).anySatisfy(event -> assertThat(event)
                .isInstanceOfSatisfying(NodesChanged.class, changed -> {
                    assertThat(changed.spaceId()).isEqualTo(space.getId());
                    assertThat(changed.actor()).isEqualTo(member);
                    assertThat(changed.nodeIds()).containsExactly(only.getId());
                }));
    }
}
