package com.nexus.canvas.application.space;

import com.nexus.canvas.application.space.query.SpaceQueryRepository;
import com.nexus.canvas.application.space.query.SpaceView;
import com.nexus.canvas.application.work.NodesChanged;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.space.SpaceMember;
import com.nexus.canvas.domain.space.SpacePreference;
import com.nexus.canvas.domain.space.SpacePreferenceRepository;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.space.SpaceRole;
import com.nexus.canvas.domain.space.Stage;
import com.nexus.canvas.domain.space.StageId;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeEvent;
import com.nexus.canvas.domain.work.NodeRepository;
import com.nexus.canvas.domain.work.NodeGraph;
import com.nexus.canvas.domain.work.NodeGraphChange;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 스페이스를 바꾸는 유스케이스. 권한은 [SpaceAccess]로 확인하고, 규칙은 `Space`가 지킨다.
/// 모든 메서드는 바뀐 스페이스를 `actor` 기준(즐겨찾기)으로 읽어 돌려준다.
@Service
@Transactional
@RequiredArgsConstructor
public class SpaceCommandService {
    private final SpaceRepository spaceRepository;
    private final SpacePreferenceRepository preferenceRepository;
    private final UserRepository userRepository;
    private final NodeRepository nodeRepository;
    private final SpaceQueryRepository spaceQueryRepository;
    private final SpaceAccess access;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    /// `openToAll`: 전체 공개(모든 사용자가 멤버). 전역 관리자만 켤 수 있다 (403).
    public record CreateSpace(SpaceKey key, String name, String desc, Collection<UserId> memberIds, boolean openToAll) {
    }

    /// 값이 null인 필드는 바꾸지 않는다. `key`는 스페이스 관리자만 바꿀 수 있다.
    /// `openToAll`은 켜기(true)만 받고 스페이스 관리자이면서 전역 관리자여야 한다 (끌 수 없다).
    public record UpdateSpace(String name, String desc, SpaceKey key, Boolean pinned, Boolean openToAll) {
    }

    /// 값이 null인 필드는 바꾸지 않는다. `color`가 빈 문자열이면 색을 지운다.
    /// `done`: 완료 스테이지로 정하거나 푼다 (여러 개 가능, 하나 이상은 남아야 한다).
    public record UpdateStage(String name, String color, Boolean done, Integer position) {
    }

    /// 만든 사람이 관리자가 되고 기본 스테이지가 생긴다. `#KEY-general` 방과 방 멤버는 `Space`가 기록한
    /// [com.nexus.canvas.domain.space.SpaceEvent]를 받는 messaging의 리스너가 같은 트랜잭션에서 만든다.
    public SpaceView create(UserId actor, CreateSpace command) {
        Instant now = clock.instant();
        Space draft = Space.create(command.key(), command.name(), command.desc(), actor, now);
        if (!spaceRepository.isKeyAvailable(draft.getKey(), null)) {
            throw new DomainException.Conflict("이미 쓰고 있는 스페이스 키입니다");
        }
        List<UserId> others = distinct(command.memberIds()).stream().filter(user -> !user.equals(actor)).toList();
        requireActiveUsers(others);
        others.forEach(user -> draft.addMember(user, SpaceRole.MEMBER, now));
        if (command.openToAll()) {
            requireGlobalAdmin(actor);
            draft.openToAll(activeUserIds(), now);
        }

        Space space = spaceRepository.save(draft);
        return view(space.getId(), actor);
    }

    /// 새로 가입한 사용자를 전체 공개 스페이스마다 일반 멤버로 넣는다 (가입한 트랜잭션 안에서).
    public void joinOpenSpaces(UserId user) {
        Instant now = clock.instant();
        for (Space space : spaceRepository.findAllOpenToAll()) {
            if (!space.isArchived() && !space.isMember(user)) {
                space.addMember(user, SpaceRole.MEMBER, now);
                spaceRepository.save(space);
            }
        }
    }

    private void requireGlobalAdmin(UserId actor) {
        boolean admin = userRepository.findById(actor).map(User::isAdmin).orElse(false);
        if (!admin) {
            throw new DomainException.Forbidden("전체 공개 스페이스는 관리자만 만들 수 있습니다");
        }
    }

    /// 지금 있는 활성 사용자 전부 (전체 공개로 켤 때 넣는다. 퇴사자는 넣지 않는다)
    private List<UserId> activeUserIds() {
        return userRepository.findAll().stream().filter(User::isActive).map(User::getId).toList();
    }

    public SpaceView update(UserId actor, SpaceId id, UpdateSpace command) {
        Space space = command.key() != null ? access.requireManager(id, actor) : access.requireMember(id, actor);
        if (command.name() != null) {
            space.rename(command.name());
        }
        if (command.desc() != null) {
            space.describe(command.desc());
        }
        if (command.key() != null && !command.key().equals(space.getKey())) {
            if (!spaceRepository.isKeyAvailable(command.key(), id)) {
                throw new DomainException.Conflict("이미 쓰고 있거나 쓰던 스페이스 키입니다");
            }
            space.changeKey(command.key(), clock.instant());
        }
        if (command.openToAll() != null && command.openToAll() != space.isOpenToAll()) {
            Guard.check(command.openToAll(), "전체 공개는 끌 수 없습니다");
            if (!space.isManager(actor)) {
                throw new DomainException.Forbidden("스페이스 관리자만 바꿀 수 있습니다");
            }
            requireGlobalAdmin(actor);
            space.openToAll(activeUserIds(), clock.instant());
        }
        spaceRepository.save(space);
        if (command.pinned() != null) {
            pin(actor, id, command.pinned());
        }
        return view(id, actor);
    }

    /// 멤버를 주어진 목록으로 바꾼다. 새로 들어온 사람은 `MEMBER`이다. 멤버나 관리자가 0명이 되면 400.
    /// 스페이스를 따라가는 방에 넣고 빼는 일은 `SpaceEvent`를 받는 messaging의 리스너가 한다.
    public SpaceView setMembers(UserId actor, SpaceId id, Collection<UserId> memberIds) {
        Space space = access.requireManager(id, actor);
        Set<UserId> target = distinct(memberIds);
        Guard.check(!target.isEmpty(), "멤버는 한 명 이상이어야 합니다");
        Set<UserId> current = memberIdsOf(space);
        List<UserId> added = target.stream().filter(user -> !current.contains(user)).toList();
        List<UserId> removed = current.stream().filter(user -> !target.contains(user)).toList();

        Instant now = clock.instant();
        requireActiveUsers(added);
        added.forEach(user -> space.addMember(user, SpaceRole.MEMBER, now));
        removed.forEach(user -> space.removeMember(user, now));
        spaceRepository.save(space);
        return view(id, actor);
    }

    public SpaceView changeMemberRole(UserId actor, SpaceId id, UserId member, SpaceRole role) {
        Space space = access.requireManager(id, actor);
        space.changeMemberRole(member, role);
        spaceRepository.save(space);
        return view(id, actor);
    }

    public SpaceView archive(UserId actor, SpaceId id) {
        Space space = access.requireManager(id, actor);
        space.archive(clock.instant());
        spaceRepository.save(space);
        return view(id, actor);
    }

    public SpaceView unarchive(UserId actor, SpaceId id) {
        Space space = access.requireManager(id, actor);
        space.unarchive();
        spaceRepository.save(space);
        return view(id, actor);
    }

    public SpaceView addStage(UserId actor, SpaceId id, String name, String color) {
        Space space = access.requireMember(id, actor);
        space.addStage(name, color);
        spaceRepository.save(space);
        return view(id, actor);
    }

    public SpaceView updateStage(UserId actor, SpaceId id, StageId stageId, UpdateStage command) {
        Space space = access.requireMember(id, actor);
        if (command.name() != null) {
            space.renameStage(stageId, command.name());
        }
        if (command.color() != null) {
            space.recolorStage(stageId, command.color().isBlank() ? null : command.color());
        }
        if (command.done() != null) {
            space.changeStageDone(stageId, command.done());
        }
        if (command.position() != null) {
            space.moveStage(stageId, command.position());
        }
        spaceRepository.save(space);
        return view(id, actor);
    }

    /// 스테이지를 지운다 (스페이스 관리자). 그 스테이지에 있던 노드는 남은 첫 스테이지로 옮긴다.
    /// 옮기는 규칙(상위 다시 열기 등)과 활동 기록은 노드 트리 규칙 그대로다.
    /// 삭제된 노드(휴지통)가 이 스테이지에 있으면 되살릴 때 스테이지를 다시 정해야 한다 (아직 처리하지 않음).
    public SpaceView removeStage(UserId actor, SpaceId id, StageId stageId) {
        Space space = access.requireManager(id, actor);
        Stage stage = space.findStage(stageId)
                .orElseThrow(() -> new DomainException.NotFound("스테이지를 찾을 수 없습니다"));
        // 완료 스테이지를 지우면 그 노드는 남은 완료 스테이지로 (완료 상태 유지), 아니면 남은 첫 스테이지로.
        // 마지막 완료 스테이지는 Space가 지우지 못하게 막는다
        Stage target = space.getStages().stream()
                .filter(other -> !other.getId().equals(stageId))
                .filter(other -> !stage.isDone() || other.isDone())
                .findFirst()
                .orElseThrow(() -> new DomainException.Invalid(stage.isDone()
                        ? "마지막 완료 스테이지는 지울 수 없습니다" : "남는 스테이지가 없습니다"));

        nodeRepository.lockSequence(id);
        List<Node> nodes = nodeRepository.findAllActiveBySpace(id);
        List<Node> inStage = nodes.stream().filter(node -> node.getStageId().equals(stageId)).toList();
        if (!inStage.isEmpty()) {
            moveNodes(space, nodes, inStage, target.getId(), actor);
        }
        space.removeStage(stageId);
        spaceRepository.save(space);
        return view(id, actor);
    }

    private void moveNodes(Space space, List<Node> nodes, List<Node> inStage, StageId targetId, UserId actor) {
        Instant now = clock.instant();
        Set<Node> updated = new LinkedHashSet<>();
        List<NodeEvent> events = new ArrayList<>();
        for (Node node : inStage) {
            NodeGraphChange change = NodeGraph.changeStage(space, nodes, node.getId(), targetId, actor, now);
            updated.addAll(change.updated());
            events.addAll(change.events());
        }
        nodeRepository.saveAll(updated);
        events.forEach(eventPublisher::publishEvent);
        eventPublisher.publishEvent(NodesChanged.of(space.getId(), actor, updated));
    }

    private void pin(UserId actor, SpaceId id, boolean pinned) {
        SpacePreference preference = preferenceRepository.findByUserAndSpace(actor, id)
                .orElseGet(() -> SpacePreference.of(actor, id));
        preference.changePinned(pinned);
        preferenceRepository.save(preference);
    }

    private SpaceView view(SpaceId id, UserId actor) {
        return spaceQueryRepository.findSpace(id, actor)
                .orElseThrow(() -> new DomainException.NotFound("스페이스를 찾을 수 없습니다"));
    }

    private Set<UserId> memberIdsOf(Space space) {
        return space.getMembers().stream()
                .map(SpaceMember::getUserId)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private Set<UserId> distinct(Collection<UserId> ids) {
        return ids == null ? new LinkedHashSet<>() : new LinkedHashSet<>(ids);
    }

    private void requireActiveUsers(Collection<UserId> ids) {
        if (ids.isEmpty()) {
            return;
        }
        List<User> found = userRepository.findAllByIds(ids);
        Guard.check(found.size() == ids.size() && found.stream().allMatch(User::isActive),
                "없거나 비활성인 사용자가 있습니다");
    }
}
