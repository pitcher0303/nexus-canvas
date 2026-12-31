package com.nexus.canvas.application.work;

import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.application.work.query.ActivityView;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.StageId;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeActivity;
import com.nexus.canvas.domain.work.NodeActivityRepository;
import com.nexus.canvas.domain.work.NodeDraft;
import com.nexus.canvas.domain.work.NodeEvent;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodePeriod;
import com.nexus.canvas.domain.work.NodeRepository;
import com.nexus.canvas.domain.work.NodeSequence;
import com.nexus.canvas.domain.work.NodeGraph;
import com.nexus.canvas.domain.work.NodeGraph.Near;
import com.nexus.canvas.domain.work.Priority;
import com.nexus.canvas.domain.work.NodeGraphChange;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 노드를 바꾸는 유스케이스. 트리 규칙(상위 다시 열기, 순서, 하위 기간 이동 등)은 `NodeTree`가 하고,
/// 서비스는 권한·잠금·저장·이벤트 발행을 맡는다.
///
/// - 쓰기는 스페이스 멤버만 (아니면 403). 보관된 스페이스는 거부한다 (400).
/// - 트리를 바꾸기 전에 그 스페이스의 `NodeSequence` 행을 잠가 같은 스페이스의 트리 쓰기를 줄 세운다.
/// - 저장한 뒤 `TreeChange.events()`를 발행한다. 노드 활동 기록은 `NodeActivityListener`(BEFORE_COMMIT)가 같은
///   트랜잭션에서 남긴다.
@Service
@Transactional
@RequiredArgsConstructor
public class NodeCommandService {
    private final NodeRepository nodeRepository;
    private final NodeActivityRepository activityRepository;
    private final UserRepository userRepository;
    private final SpaceAccess access;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    /// `nearId`가 있으면 그 노드의 앞(`nearAfter` false)·뒤(true)에 넣고, 없으면 같은 상위의 맨 뒤에 넣는다.
    /// 기간을 안 주면 기준 노드(near 또는 상위)의 기간을 물려받는다.
    /// `originMessageId`가 있으면 그 메시지로 만든 노드다 (노드 상세 "만든 메시지", 그 방에 시스템 메시지).
    public record CreateNode(SpaceId spaceId, NodeId parentId, String title, String desc, UserId assigneeId,
                             Priority priority, LocalDate start, LocalDate due, NodeId nearId, boolean nearAfter,
                             MessageId originMessageId) {
    }

    /// 값이 null인 필드는 바꾸지 않는다. `unassign`이 true면 담당자를 비운다 (`assigneeId`는 무시).
    public record UpdateNode(String title, String desc, UserId assigneeId, boolean unassign, Priority priority,
                             StageId stageId) {
    }

    private record Context(Space space, List<Node> active, Node node) {
    }

    public NodeChanges create(UserId actor, CreateNode command) {
        Space space = writableSpace(command.spaceId(), actor);
        requireActiveUser(command.assigneeId());
        Instant now = clock.instant();
        NodeDraft draft = new NodeDraft(space.getId(), command.parentId(), command.title(), command.desc(),
                firstStage(space), command.assigneeId(), command.priority(),
                periodOf(command.start(), command.due()), command.originMessageId());
        NodeSequence sequence = nodeRepository.lockSequence(space.getId());
        List<Node> active = nodeRepository.findAllActiveBySpace(space.getId());
        Near near = command.nearId() == null ? null : new Near(command.nearId(), command.nearAfter());

        NodeGraphChange change = NodeGraph.create(space, active, draft, sequence.next(), near, actor, now);
        NodeChanges result = commit(actor, space, change, null);
        if (command.originMessageId() != null && !result.created().isEmpty()) {
            NodeView created = result.created().getFirst();
            eventPublisher.publishEvent(new NodeCreatedFromMessage(created.id(), created.key(),
                    command.originMessageId(), actor, now));
        }
        return result;
    }

    public NodeChanges update(UserId actor, NodeId id, UpdateNode command) {
        Context context = writable(actor, id, false);
        Space space = context.space();
        Node node = context.node();
        Instant now = clock.instant();
        List<Node> touched = new ArrayList<>();
        if (command.title() != null) {
            node.retitle(command.title());
            touched.add(node);
        }
        if (command.desc() != null) {
            node.describe(command.desc());
            touched.add(node);
        }
        if (command.priority() != null) {
            node.prioritize(command.priority());
            touched.add(node);
        }
        NodeGraphChange assigned = NodeGraphChange.none();
        if (command.unassign()) {
            assigned = NodeGraph.assign(space, node, null, actor, now);
        } else if (command.assigneeId() != null) {
            requireActiveUser(command.assigneeId());
            assigned = NodeGraph.assign(space, node, command.assigneeId(), actor, now);
        }
        NodeGraphChange staged = NodeGraphChange.none();
        if (command.stageId() != null) {
            staged = NodeGraph.changeStage(space, context.active(), id, command.stageId(), actor, now);
        }
        return commit(actor, space, combine(touched, assigned, staged), id);
    }

    /// 기간을 바꾼다. `withChildren`이면 시작일이 움직인 날 수만큼 하위 전체도 옮긴다.
    public NodeChanges changePeriod(UserId actor, NodeId id, LocalDate start, LocalDate due, boolean withChildren) {
        Context context = writable(actor, id, false);
        NodeGraphChange change = NodeGraph.changePeriod(context.space(), context.active(), id, start, due,
                withChildren, actor, clock.instant());
        return commit(actor, context.space(), change, id);
    }

    /// `targetId` 앞(`after` false)·뒤(true)로 옮긴다. 상위가 다르면 target의 상위 아래로 간다.
    public NodeChanges move(UserId actor, NodeId id, NodeId targetId, boolean after) {
        Context context = writable(actor, id, false);
        NodeGraphChange change = NodeGraph.move(context.space(), context.active(), id, targetId, after,
                actor, clock.instant());
        return commit(actor, context.space(), change, id);
    }

    /// `parentId`의 마지막 하위로 옮긴다. 자기 자신이나 자기 하위 안으로는 옮길 수 없다.
    public NodeChanges moveInto(UserId actor, NodeId id, NodeId parentId) {
        Context context = writable(actor, id, false);
        NodeGraphChange change = NodeGraph.moveInto(context.space(), context.active(), id, parentId,
                actor, clock.instant());
        return commit(actor, context.space(), change, id);
    }

    /// `id` 자리에 새 상위 노드를 만들고 `id`를 그 아래로 옮긴다. 새 노드는 첫 스테이지에서 시작한다.
    public NodeChanges wrap(UserId actor, NodeId id, String title, UserId assigneeId, String desc) {
        Context context = writable(actor, id, false);
        Space space = context.space();
        requireActiveUser(assigneeId);
        NodeDraft draft = new NodeDraft(space.getId(), null, title, desc == null ? "" : desc, firstStage(space), assigneeId,
                null, null, null);
        NodeSequence sequence = nodeRepository.lockSequence(space.getId());
        NodeGraphChange change = NodeGraph.wrap(space, context.active(), id, draft, sequence.next(),
                actor, clock.instant());
        return commit(actor, space, change, null);
    }

    /// 소프트 삭제. 하위는 한 단계 위로 올라간다. 되살리기는 `restore`.
    public NodeChanges delete(UserId actor, NodeId id) {
        Context context = writable(actor, id, false);
        NodeGraphChange change = NodeGraph.delete(context.space(), context.active(), id, actor, clock.instant());
        return commit(actor, context.space(), change, id);
    }

    public NodeChanges restore(UserId actor, NodeId id) {
        Context context = writable(actor, id, true);
        NodeGraphChange change = NodeGraph.restore(context.space(), context.active(), context.node(),
                actor, clock.instant());
        return commit(actor, context.space(), change, id);
    }

    /// 댓글. 빈 글은 400.
    public ActivityView comment(UserId actor, NodeId id, String text) {
        Node node = nodeRepository.findById(id)
                .orElseThrow(() -> new DomainException.NotFound("노드를 찾을 수 없습니다"));
        access.requireMember(node.getSpaceId(), actor);
        NodeActivity saved = activityRepository.save(NodeActivity.comment(id, actor, clock.instant(), text));
        return new ActivityView(saved.getId().value(), id, actor, saved.getAt(), ActivityView.Type.COMMENT,
                saved.getText(), null, null, null);
    }

    private Space writableSpace(SpaceId spaceId, UserId actor) {
        Space space = access.requireMember(spaceId, actor);
        Guard.check(!space.isArchived(), "보관된 스페이스는 바꿀 수 없습니다");
        return space;
    }

    /// 노드를 찾아 쓰기 권한을 확인하고 트리 쓰기를 위해 스페이스를 잠근다.
    /// `deleted`가 true면 삭제된 노드를, false면 삭제되지 않은 노드를 기대한다 (아니면 404).
    ///
    /// 노드는 **잠근 뒤에** 읽는다. 잠금을 기다리는 동안 다른 요청이 커밋한 값을 보고 그 위에 자기 필드만 쓰므로,
    /// 제목과 담당자를 동시에 바꾸면 둘 다 반영된다 (같은 필드는 마지막 요청이 이긴다). 잠그기 전에 읽으면
    /// 낡은 노드로 `@Version` 검사에 걸려 409가 난다.
    private Context writable(UserId actor, NodeId id, boolean deleted) {
        SpaceId spaceId = nodeRepository.findSpaceId(id)
                .orElseThrow(() -> new DomainException.NotFound("노드를 찾을 수 없습니다"));
        Space space = writableSpace(spaceId, actor);
        nodeRepository.lockSequence(space.getId());
        Node node = nodeRepository.findById(id)
                .filter(found -> found.isDeleted() == deleted)
                .orElseThrow(() -> new DomainException.NotFound("노드를 찾을 수 없습니다"));
        return new Context(space, nodeRepository.findAllActiveBySpace(space.getId()), node);
    }

    /// 담당자는 없을 수 있다 (null이면 확인하지 않는다). 있으면 활성 사용자여야 한다.
    private void requireActiveUser(UserId id) {
        if (id == null) {
            return;
        }
        userRepository.findById(id).filter(User::isActive)
                .orElseThrow(() -> new DomainException.Invalid("없거나 비활성인 사용자입니다"));
    }

    private StageId firstStage(Space space) {
        return space.firstStage()
                .orElseThrow(() -> new DomainException.NotFound("스테이지를 찾을 수 없습니다")).getId();
    }

    private NodePeriod periodOf(LocalDate start, LocalDate due) {
        return start == null && due == null ? null : new NodePeriod(start, due);
    }

    /// 바뀐 노드를 저장하고 이벤트를 발행한 뒤 응답용으로 정리한다. `self`는 요청한 노드(reopened에서 뺀다).
    private NodeChanges commit(UserId actor, Space space, NodeGraphChange change, NodeId self) {
        nodeRepository.saveAll(change.updated());
        change.events().forEach(eventPublisher::publishEvent);
        eventPublisher.publishEvent(NodesChanged.of(space.getId(), actor, change.updated()));
        return NodeChanges.of(space.getKey(), change, self);
    }

    /// 여러 TreeChange와 직접 고친 노드를 하나로 합친다 (중복 없이, 바뀐 순서 유지).
    private static NodeGraphChange combine(Collection<Node> touched, NodeGraphChange... changes) {
        Set<Node> updated = new LinkedHashSet<>(touched);
        Set<Node> created = new LinkedHashSet<>();
        Set<Node> reopened = new LinkedHashSet<>();
        Set<Node> completed = new LinkedHashSet<>();
        Set<Node> deleted = new LinkedHashSet<>();
        Set<Node> restored = new LinkedHashSet<>();
        List<NodeEvent> events = new ArrayList<>();
        for (NodeGraphChange change : changes) {
            updated.addAll(change.updated());
            created.addAll(change.created());
            reopened.addAll(change.reopened());
            completed.addAll(change.completed());
            deleted.addAll(change.deleted());
            restored.addAll(change.restored());
            events.addAll(change.events());
        }
        return new NodeGraphChange(List.copyOf(updated), List.copyOf(created), List.copyOf(reopened),
                List.copyOf(completed), List.copyOf(deleted), List.copyOf(restored), List.copyOf(events));
    }
}
