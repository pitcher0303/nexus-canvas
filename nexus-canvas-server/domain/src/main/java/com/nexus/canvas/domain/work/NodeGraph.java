package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.Sprint;
import com.nexus.canvas.domain.space.StageId;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.OptionalDouble;

/// 노드 트리 규칙 (도메인 서비스, 상태 없음). 웹 nodeRules.ts의 규칙을 옮겼다.
///
/// 여러 노드에 걸친 규칙(상위 재오픈, 형제 순서, 하위 기간 이동, 삭제·되살리기,
/// 스테이지 삭제·스프린트 삭제에 따른 노드 이동)을 여기서만 한다.
/// 이 규칙과 얽힌 Node 메서드는 package-private이라 NodeTree 밖에서는 부를 수 없다.
///
/// - nodes는 그 스페이스의 삭제되지 않은 노드 전부다 (NodeRepository.findAllActiveBySpace).
/// - 입력으로 받은 Node 객체를 직접 바꾸고, 바뀐 노드와 일어난 일([NodeEvent])을 TreeChange로 돌려준다.
///   저장과 이벤트 발행은 서비스가 한다. actor(누가)와 at(언제)은 이벤트에 붙는다.
/// - 호출하기 전에 서비스가 스페이스의 NodeSequence 행을 잠가야 한다 (트리 쓰기를 줄 세운다).
/// - 보관된 스페이스는 거부한다. 담당자가 활성 사용자인지는 identity 쪽이므로 서비스가 확인한다.
public final class NodeGraph {

    /// 형제 사이에 넣을 때 기준 노드. after가 true면 그 노드 뒤, false면 앞.
    public record Near(NodeId id, boolean after) {
    }

    private NodeGraph() {
    }

    /// 노드를 만든다. draft의 spaceId는 쓰지 않고 space를 따른다. 담당자는 스페이스 멤버, 스테이지는
    /// 그 스페이스의 것이어야 한다. 기간이 없으면 기준 노드(near 또는 상위)의 기간을 물려받는다.
    /// 새 노드가 완료 상태가 아니면 완료된 상위 체인을 다시 연다. near가 없으면 맨 뒤에 둔다.
    public static NodeGraphChange create(Space space, List<Node> nodes, NodeDraft draft, int number, Near near,
                                         UserId actor, Instant at) {
        requireWritable(space);
        NodeTracer forest = new NodeTracer(space.getId(), nodes);
        Node parent = draft.parentId() == null ? null : forest.require(draft.parentId());
        Node nearNode = near == null ? null : forest.require(near.id());
        Guard.check(nearNode == null || Objects.equals(nearNode.getParentId(), draft.parentId()),
                "기준 노드가 같은 상위 안에 있지 않습니다");
        Node base = nearNode != null ? nearNode : parent;
        Node node = newNode(space, draft, draft.parentId(), base == null ? NodePeriod.none() : base.getPeriod(),
                number, RankKey.initial());
        forest.add(node);
        ChangeSet changes = new ChangeSet(actor, at);
        changes.created(node);
        placeAmong(forest, node, nearNode, near == null || near.after(), changes);
        if (!isDone(space, node)) {
            reopenAncestors(space, forest, node, changes);
        }
        return changes.build();
    }

    /// 스테이지를 바꾼다. 완료가 아닌 스테이지로 가면 완료된 상위 체인을 다시 연다.
    /// 같은 스테이지면 아무것도 바꾸지 않는다.
    public static NodeGraphChange changeStage(Space space, List<Node> nodes, NodeId id, StageId stageId,
                                              UserId actor, Instant at) {
        requireWritable(space);
        NodeTracer forest = new NodeTracer(space.getId(), nodes);
        Node node = forest.require(id);
        boolean nowDone = space.findStage(stageId)
                .orElseThrow(() -> new DomainException.NotFound("스테이지를 찾을 수 없습니다")).isDone();
        if (node.getStageId().equals(stageId)) {
            return NodeGraphChange.none();
        }
        boolean wasDone = isDone(space, node);
        StageId from = node.getStageId();
        ChangeSet changes = new ChangeSet(actor, at);
        node.changeStage(stageId);
        changes.stageChanged(node, from, stageId);
        if (nowDone && !wasDone) {
            changes.completed(node);
        }
        if (!nowDone) {
            if (wasDone) {
                changes.reopened(node);
            }
            reopenAncestors(space, forest, node, changes);
        }
        return changes.build();
    }

    /// 담당자를 바꾼다. 스페이스 멤버만 담당자가 될 수 있다. `assigneeId`가 null이면 담당자를 비운다.
    /// 같은 담당자면 아무것도 바꾸지 않는다.
    public static NodeGraphChange assign(Space space, Node node, UserId assigneeId, UserId actor, Instant at) {
        requireWritable(space);
        Guard.required(node, "노드가 필요합니다");
        Guard.check(node.getSpaceId().equals(space.getId()), "다른 스페이스의 노드입니다");
        Guard.check(!node.isDeleted(), "삭제된 노드는 바꿀 수 없습니다");
        requireMember(space, assigneeId);
        if (Objects.equals(node.getAssigneeId(), assigneeId)) {
            return NodeGraphChange.none();
        }
        UserId from = node.getAssigneeId();
        node.assign(assigneeId);
        ChangeSet changes = new ChangeSet(actor, at);
        changes.assigned(node, from, assigneeId);
        return changes.build();
    }

    /// 기간을 바꾼다 (시작이 마감보다 늦으면 마감을 시작에 맞춘다).
    /// withChildren이면 시작일이 움직인 날 수만큼 하위 전체도 옮긴다.
    /// 시작이 없었거나 없어지면 하위는 옮기지 않는다.
    public static NodeGraphChange changePeriod(Space space, List<Node> nodes, NodeId id,
                                               LocalDate start, LocalDate due, boolean withChildren,
                                               UserId actor, Instant at) {
        requireWritable(space);
        NodeTracer forest = new NodeTracer(space.getId(), nodes);
        Node node = forest.require(id);
        LocalDate oldStart = node.getPeriod().start();
        NodePeriod next = new NodePeriod(start, due);
        node.changePeriod(next);
        ChangeSet changes = new ChangeSet(actor, at);
        changes.touch(node);
        if (withChildren && oldStart != null && next.start() != null) {
            long days = ChronoUnit.DAYS.between(oldStart, next.start());
            if (days != 0) {
                for (Node child : forest.descendants(id)) {
                    child.changePeriod(shifted(child.getPeriod(), days));
                    changes.touch(child);
                }
            }
        }
        return changes.build();
    }

    /// 옮긴다: moved를 target 앞/뒤로. 상위가 다르면 target의 상위 아래로 간다.
    /// 자기 하위로는 옮길 수 없다(400). 상위가 바뀌고 옮긴 노드가 열려 있으면 새 상위 체인을 다시 연다.
    public static NodeGraphChange move(Space space, List<Node> nodes, NodeId movedId, NodeId targetId, boolean after,
                                       UserId actor, Instant at) {
        requireWritable(space);
        NodeTracer forest = new NodeTracer(space.getId(), nodes);
        Node moved = forest.require(movedId);
        Node target = forest.require(targetId);
        Guard.check(moved != target, "자기 자신 옆으로는 옮길 수 없습니다");
        Guard.check(forest.descendants(movedId).stream().noneMatch(d -> d == target),
                "자기 하위로는 옮길 수 없습니다");
        boolean reparent = !Objects.equals(moved.getParentId(), target.getParentId());
        moved.placeAt(target.getParentId(), moved.getRank());
        ChangeSet changes = new ChangeSet(actor, at);
        changes.touch(moved);
        placeAmong(forest, moved, target, after, changes);
        if (reparent && !isDone(space, moved)) {
            reopenAncestors(space, forest, moved, changes);
        }
        return changes.build();
    }

    /// 옮긴다: moved를 parent의 마지막 하위로 넣는다 (상위 아래로 "넣기").
    /// 자기 자신이나 자기 하위 안으로는 옮길 수 없다(400). 상위가 바뀌고 옮긴 노드가 열려 있으면 새 상위 체인을 다시 연다.
    public static NodeGraphChange moveInto(Space space, List<Node> nodes, NodeId movedId, NodeId parentId,
                                           UserId actor, Instant at) {
        requireWritable(space);
        NodeTracer forest = new NodeTracer(space.getId(), nodes);
        Node moved = forest.require(movedId);
        Node parent = forest.require(parentId);
        Guard.check(moved != parent, "자기 자신 아래로는 옮길 수 없습니다");
        Guard.check(forest.descendants(movedId).stream().noneMatch(d -> d == parent),
                "자기 하위로는 옮길 수 없습니다");
        boolean reparent = !Objects.equals(moved.getParentId(), parent.getId());
        moved.placeAt(parent.getId(), moved.getRank());
        ChangeSet changes = new ChangeSet(actor, at);
        changes.touch(moved);
        placeAmong(forest, moved, null, true, changes);
        if (reparent && !isDone(space, moved)) {
            reopenAncestors(space, forest, moved, changes);
        }
        return changes.build();
    }

    /// 새 상위로 묶는다: id 자리에 새 노드를 만들고 id를 그 아래로 옮긴다.
    /// 새 노드는 id의 기간을 물려받고(draft에 기간이 없으면), id가 있던 순서 키를 그대로 쓴다.
    /// draft의 spaceId·parentId는 쓰지 않는다.
    public static NodeGraphChange wrap(Space space, List<Node> nodes, NodeId id, NodeDraft draft, int number,
                                       UserId actor, Instant at) {
        requireWritable(space);
        NodeTracer forest = new NodeTracer(space.getId(), nodes);
        Node node = forest.require(id);
        Node wrapper = newNode(space, draft, node.getParentId(), node.getPeriod(), number, node.getRank());
        forest.add(wrapper);
        ChangeSet changes = new ChangeSet(actor, at);
        changes.created(wrapper);
        node.placeAt(wrapper.getId(), RankKey.initial());
        changes.touch(node);
        if (!isDone(space, wrapper)) {
            reopenAncestors(space, forest, wrapper, changes);
        }
        return changes.build();
    }

    /// 소프트 삭제. 하위는 삭제된 노드의 바로 상위로 한 단계 올려 그 자리에 순서대로 끼운다
    /// (삭제한 노드가 루트 노드면 하위가 루트 노드가 된다). 열린 하위가 완료된 상위 밑으로
    /// 가면 상위 체인을 다시 연다. 삭제된 노드는 되살릴 때 쓰도록 상위와 순서 키를 그대로 둔다.
    /// 다른 형제의 키는 바뀌지 않는다 (올라온 하위만 바뀐다).
    public static NodeGraphChange delete(Space space, List<Node> nodes, NodeId id, UserId actor, Instant at) {
        requireWritable(space);
        NodeTracer forest = new NodeTracer(space.getId(), nodes);
        Node node = forest.require(id);
        NodeId parentId = node.getParentId();
        List<Node> siblings = new ArrayList<>(forest.siblings(parentId));
        List<Node> children = forest.siblings(id);
        int position = siblings.indexOf(node);
        siblings.remove(position);
        node.softDelete(actor, at);
        ChangeSet changes = new ChangeSet(actor, at);
        changes.deleted(node);
        insertAt(siblings, position, children, parentId, changes);
        for (Node child : children) {
            if (!isDone(space, child)) {
                reopenAncestors(space, forest, child, changes);
            }
        }
        return changes.build();
    }

    /// 되살린다. 원래 상위가 살아 있으면 그 아래 원래 순서 키 자리에(키가 다른 형제와 겹치면 그 뒤에 새 키로),
    /// 아니면 루트 노드로 맨 뒤에 둔다.
    /// 삭제 때 위로 올라간 하위는 다시 데려오지 않는다. 열린 상태면 상위 체인을 다시 연다.
    /// 그 사이 없어진 스테이지에 있던 노드는 첫 스테이지로 보낸다.
    /// activeNodes는 삭제되지 않은 노드 전부이고, deleted는 되살릴 노드다.
    public static NodeGraphChange restore(Space space, List<Node> activeNodes, Node deleted,
                                          UserId actor, Instant at) {
        requireWritable(space);
        Guard.check(deleted.isDeleted(), "삭제된 노드가 아닙니다");
        Guard.check(deleted.getSpaceId().equals(space.getId()), "다른 스페이스의 노드입니다");
        NodeTracer forest = new NodeTracer(space.getId(), activeNodes);
        NodeId originalParent = deleted.getParentId();
        boolean parentAlive = originalParent == null || forest.find(originalParent).isPresent();
        NodeId parentId = parentAlive ? originalParent : null;
        List<Node> siblings = new ArrayList<>(forest.siblings(parentId));
        String originalRank = deleted.getRank();
        int position = siblings.size();
        if (parentAlive) {
            position = 0;
            while (position < siblings.size() && siblings.get(position).getRank().compareTo(originalRank) <= 0) {
                position++;
            }
        }
        boolean keepRank = parentAlive && siblings.stream().noneMatch(s -> s.getRank().equals(originalRank));
        deleted.restore();
        if (space.findStage(deleted.getStageId()).isEmpty()) {
            StageId first = space.firstStage()
                    .orElseThrow(() -> new DomainException.NotFound("스테이지를 찾을 수 없습니다")).getId();
            deleted.changeStage(first);
        }
        ChangeSet changes = new ChangeSet(actor, at);
        changes.restored(deleted);
        if (!keepRank) {
            insertAt(siblings, position, List.of(deleted), parentId, changes);
        }
        forest.add(deleted);
        if (!isDone(space, deleted)) {
            reopenAncestors(space, forest, deleted, changes);
        }
        return changes.build();
    }

    /// 스프린트를 지울 때 그 스프린트에 속한 노드(시작일 기준)의 기간을 처리한다.
    ///
    /// - `KEEP`: 아무것도 바꾸지 않는다.
    /// - `BACKLOG`: 기간(시작·마감)을 비운다.
    /// - `NEXT`: 다음 스프린트(같은 스페이스에서 시작일이 더 늦은 것 중 가장 빠른 것) 시작일로
    ///   길이를 유지하며 옮긴다 (하위는 따로 옮기지 않는다). 다음 스프린트가 없으면 그대로 둔다.
    public static NodeGraphChange applySprintRemoval(Space space, List<Node> nodes, Sprint removed,
                                                     List<Sprint> spaceSprints, SprintRemovalMode mode,
                                                     UserId actor, Instant at) {
        requireWritable(space);
        Guard.required(removed, "삭제할 스프린트가 필요합니다");
        Guard.check(removed.getSpaceId().equals(space.getId()), "다른 스페이스의 스프린트입니다");
        Guard.required(mode, "처리 방식이 필요합니다");
        new NodeTracer(space.getId(), nodes);
        if (mode == SprintRemovalMode.KEEP) {
            return NodeGraphChange.none();
        }
        List<Node> affected = nodes.stream()
                .filter(node -> sprintOf(List.of(removed), node).isPresent())
                .toList();
        if (affected.isEmpty()) {
            return NodeGraphChange.none();
        }
        ChangeSet changes = new ChangeSet(actor, at);
        if (mode == SprintRemovalMode.BACKLOG) {
            for (Node node : affected) {
                node.changePeriod(NodePeriod.none());
                changes.touch(node);
            }
            return changes.build();
        }
        LocalDate removedStart = removed.getPeriod().start();
        Optional<Sprint> next = spaceSprints == null ? Optional.empty() : spaceSprints.stream()
                .filter(s -> s.getSpaceId().equals(space.getId())
                        && !s.getId().equals(removed.getId())
                        && s.getPeriod().start().isAfter(removedStart))
                .min(Comparator.comparing(s -> s.getPeriod().start()));
        if (next.isEmpty()) {
            return NodeGraphChange.none();
        }
        LocalDate nextStart = next.get().getPeriod().start();
        for (Node node : affected) {
            NodePeriod current = node.getPeriod();
            LocalDate nextDue = current.due() == null
                    ? nextStart
                    : nextStart.plusDays(ChronoUnit.DAYS.between(current.start(), current.due()));
            node.changePeriod(new NodePeriod(nextStart, nextDue));
            changes.touch(node);
        }
        return changes.build();
    }

    /// 진행률 0~1. 하위가 없으면 비어 있다 (그리지 않음). 저장하지 않고 조회 때 계산한다.
    public static OptionalDouble progressOf(Space space, List<Node> nodes, NodeId id) {
        List<Node> all = new NodeTracer(space.getId(), nodes).descendants(id);
        if (all.isEmpty()) {
            return OptionalDouble.empty();
        }
        return OptionalDouble.of((double) all.stream().filter(n -> isDone(space, n)).count() / all.size());
    }

    /// 노드의 스프린트. 저장하지 않고 시작일이 속한 스프린트로 정한다.
    public static Optional<Sprint> sprintOf(List<Sprint> sprints, Node node) {
        LocalDate start = node.getPeriod().start();
        if (start == null) {
            return Optional.empty();
        }
        return sprints.stream()
                .filter(s -> s.getSpaceId().equals(node.getSpaceId()))
                .filter(s -> !start.isBefore(s.getPeriod().start()) && !start.isAfter(s.getPeriod().end()))
                .findFirst();
    }

    // ---- 도우미 ----

    private static void requireWritable(Space space) {
        Guard.required(space, "스페이스가 필요합니다");
        Guard.check(!space.isArchived(), "보관된 스페이스는 바꿀 수 없습니다");
    }

    /// 담당자는 없을 수 있다 (null = 담당자 없음). 있으면 스페이스 멤버여야 한다.
    private static void requireMember(Space space, UserId userId) {
        if (userId == null) {
            return;
        }
        Guard.check(space.isMember(userId), "담당자는 스페이스 멤버여야 합니다");
    }

    private static boolean isDone(Space space, Node node) {
        return space.isDoneStage(node.getStageId());
    }

    /// draft로 새 노드를 만든다. draft의 spaceId는 쓰지 않고 space를 따른다. 기간이 없으면 inherited를 쓴다.
    private static Node newNode(Space space, NodeDraft draft, NodeId parentId, NodePeriod inherited,
                                int number, String rank) {
        Guard.required(draft, "노드 내용이 필요합니다");
        requireMember(space, draft.assigneeId());
        Guard.check(space.findStage(draft.stageId()).isPresent(), "스테이지가 이 스페이스에 없습니다");
        NodePeriod period = draft.period() == null || draft.period().isEmpty() ? inherited : draft.period();
        return Node.create(new NodeDraft(space.getId(), parentId, draft.title(), draft.desc(), draft.stageId(),
                draft.assigneeId(), draft.priority(), period, draft.originMessageId()), number, rank);
    }

    /// 열린 상태가 된 node의 완료된 상위 체인을 모두 다시 연다 (첫 번째 다음의 미완료 스테이지로).
    private static void reopenAncestors(Space space, NodeTracer forest, Node node, ChangeSet changes) {
        StageId to = space.reopenStage().getId();
        for (Node ancestor : forest.ancestors(node.getId())) {
            if (isDone(space, ancestor)) {
                StageId from = ancestor.getStageId();
                ancestor.changeStage(to);
                changes.stageChanged(ancestor, from, to);
                changes.reopened(ancestor);
            }
        }
    }

    /// node를 target 앞/뒤(없으면 맨 뒤)로 넣는다. 바뀌는 것은 node의 순서 키 하나다.
    private static void placeAmong(NodeTracer forest, Node node, Node target, boolean after, ChangeSet changes) {
        List<Node> siblings = new ArrayList<>(forest.siblings(node.getParentId()));
        siblings.remove(node);
        int at = target == null ? -1 : siblings.indexOf(target);
        insertAt(siblings, at < 0 ? siblings.size() : at + (after ? 1 : 0), List.of(node), node.getParentId(),
                changes);
    }

    /// inserted를 siblings(inserted는 빠져 있다)의 position 자리에 순서대로 끼운다. 앞뒤 이웃의 키 사이에서
    /// 새 키를 정하므로 이웃은 바뀌지 않는다. 키가 너무 길어지거나 이웃 키가 어긋나 있으면
    /// 같은 상위의 형제 전체를 다시 고르게 나눈다 (드물다).
    private static void insertAt(List<Node> siblings, int position, List<Node> inserted, NodeId parentId,
                                 ChangeSet changes) {
        if (inserted.isEmpty()) {
            return;
        }
        String before = position > 0 ? siblings.get(position - 1).getRank() : null;
        String next = position < siblings.size() ? siblings.get(position).getRank() : null;
        List<String> keys = null;
        if (before == null || next == null || before.compareTo(next) < 0) {
            keys = RankKey.betweenMany(before, next, inserted.size());
        }
        if (keys == null || keys.stream().anyMatch(key -> key.length() > RankKey.MAX_LENGTH)) {
            List<Node> all = new ArrayList<>(siblings);
            all.addAll(position, inserted);
            respread(all, parentId, changes);
            return;
        }
        for (int i = 0; i < inserted.size(); i++) {
            inserted.get(i).placeAt(parentId, keys.get(i));
            changes.touch(inserted.get(i));
        }
    }

    /// ordered를 parentId 아래 고르게 나눈 키로 다시 놓는다. 상위나 키가 달라진 노드만 바뀐 것으로 모은다.
    private static void respread(List<Node> ordered, NodeId parentId, ChangeSet changes) {
        List<String> keys = RankKey.spread(ordered.size());
        for (int i = 0; i < ordered.size(); i++) {
            Node sibling = ordered.get(i);
            if (!Objects.equals(sibling.getParentId(), parentId) || !sibling.getRank().equals(keys.get(i))) {
                sibling.placeAt(parentId, keys.get(i));
                changes.touch(sibling);
            }
        }
    }

    private static NodePeriod shifted(NodePeriod period, long days) {
        return new NodePeriod(
                period.start() == null ? null : period.start().plusDays(days),
                period.due() == null ? null : period.due().plusDays(days));
    }
}
