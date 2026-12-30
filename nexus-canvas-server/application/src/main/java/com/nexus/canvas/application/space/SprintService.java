package com.nexus.canvas.application.space;

import com.nexus.canvas.application.work.NodeView;
import com.nexus.canvas.application.work.NodesChanged;
import com.nexus.canvas.domain.common.DateRange;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.Sprint;
import com.nexus.canvas.domain.space.SprintId;
import com.nexus.canvas.domain.space.SprintRepository;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeRepository;
import com.nexus.canvas.domain.work.NodeGraph;
import com.nexus.canvas.domain.work.SprintRemovalMode;
import com.nexus.canvas.domain.work.NodeGraphChange;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 스프린트 유스케이스. 읽기·쓰기 모두 스페이스 멤버만 (읽기는 전역 관리자도). 보관된 스페이스는 쓸 수 없다.
/// 스프린트를 지울 때 그 스프린트에 속한 노드(시작일 기준)를 어떻게 할지는 `NodeTree`가 정한다.
@Service
@Transactional
@RequiredArgsConstructor
public class SprintService {
    private final SprintRepository sprintRepository;
    private final NodeRepository nodeRepository;
    private final SpaceAccess access;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    public record SprintView(SprintId id, SpaceId spaceId, String name, LocalDate start, LocalDate end) {

        static SprintView of(Sprint sprint) {
            return new SprintView(sprint.getId(), sprint.getSpaceId(), sprint.getName(),
                    sprint.getPeriod().start(), sprint.getPeriod().end());
        }
    }

    /// 지운 스프린트와, 노드 처리로 기간이 바뀐 노드들
    public record SprintRemoval(SprintView removed, List<NodeView> changed) {
    }

    @Transactional(readOnly = true)
    public List<SprintView> sprints(UserId viewer, SpaceId spaceId) {
        access.requireMemberOrAdmin(spaceId, viewer);
        return sprintRepository.findAllBySpace(spaceId).stream()
                .sorted(Comparator.comparing((Sprint sprint) -> sprint.getPeriod().start()))
                .map(SprintView::of).toList();
    }

    public SprintView create(UserId actor, SpaceId spaceId, String name, LocalDate start, LocalDate end) {
        writableSpace(spaceId, actor);
        return SprintView.of(sprintRepository.save(Sprint.create(spaceId, name, new DateRange(start, end))));
    }

    public SprintView update(UserId actor, SprintId id, String name, LocalDate start, LocalDate end) {
        Sprint sprint = load(id);
        writableSpace(sprint.getSpaceId(), actor);
        sprint.update(name, new DateRange(start, end));
        return SprintView.of(sprintRepository.save(sprint));
    }

    /// 스프린트를 지운다. `mode`: KEEP 노드 기간 그대로, NEXT 다음 스프린트 시작일로 길이를 유지해 옮김,
    /// BACKLOG 기간을 비움.
    public SprintRemoval delete(UserId actor, SprintId id, SprintRemovalMode mode) {
        Sprint sprint = load(id);
        Space space = writableSpace(sprint.getSpaceId(), actor);
        Guard.required(mode, "처리 방식이 필요합니다");
        List<NodeView> changed = List.of();
        if (mode != SprintRemovalMode.KEEP) {
            nodeRepository.lockSequence(space.getId());
            List<Node> active = nodeRepository.findAllActiveBySpace(space.getId());
            NodeGraphChange change = NodeGraph.applySprintRemoval(space, active, sprint,
                    sprintRepository.findAllBySpace(space.getId()), mode, actor, clock.instant());
            nodeRepository.saveAll(change.updated());
            eventPublisher.publishEvent(NodesChanged.of(space.getId(), actor, change.updated()));
            changed = change.updated().stream().map(node -> NodeView.of(space.getKey(), node)).toList();
        }
        SprintView removed = SprintView.of(sprint);
        sprintRepository.delete(sprint);
        return new SprintRemoval(removed, changed);
    }

    private Space writableSpace(SpaceId spaceId, UserId actor) {
        Space space = access.requireMember(spaceId, actor);
        Guard.check(!space.isArchived(), "보관된 스페이스는 바꿀 수 없습니다");
        return space;
    }

    private Sprint load(SprintId id) {
        return sprintRepository.findById(id)
                .orElseThrow(() -> new DomainException.NotFound("스프린트를 찾을 수 없습니다"));
    }
}
