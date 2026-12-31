package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.data.domain.AbstractAggregateRoot;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

/// 스페이스 (애그리거트 루트). 노드·채널·스프린트를 묶는다. 키는 바꿀 수 있다.
/// 스페이스 생성·키 변경·멤버 변경은 [SpaceEvent]로 기록하고 저장할 때 Spring Data가 발행한다.
@Entity
@Table(name = "spaces", uniqueConstraints = @UniqueConstraint(columnNames = "space_key"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Space extends AbstractAggregateRoot<Space> {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private SpaceId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "space_key", nullable = false))
    private SpaceKey key;

    /// 예전 키. 예전 표시 키(OLD-104)로 들어오는 주소·검색을 넘기는 데 쓴다
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "space_id", nullable = false)
    private List<SpaceKeyHistory> keyHistory = new ArrayList<>();

    public List<SpaceKeyHistory> getKeyHistory() {
        return keyHistory.isEmpty() ? Collections.emptyList() : Collections.unmodifiableList(keyHistory);
    }

    @Column(nullable = false)
    private String name;

    /// 마크다운 설명
    @Column(name = "description", columnDefinition = "text")
    private String desc;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "space_id", nullable = false)
    private List<SpaceMember> members = new ArrayList<>();

    public List<SpaceMember> getMembers() {
        return members.isEmpty() ? Collections.emptyList() : Collections.unmodifiableList(members);
    }

    /// 목록 순서가 곧 스테이지 순서
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "space_id", nullable = false)
    @OrderColumn(name = "position")
    private List<Stage> stages = new ArrayList<>();

    public List<Stage> getStages() {
        return stages.isEmpty() ? Collections.emptyList() : Collections.unmodifiableList(stages);
    }

    /// 값이 있으면 보관된 스페이스. 지우지 않고 읽기 전용으로 남긴다 (키는 계속 쓰는 것으로 본다)
    private Instant archivedAt;

    /// 전체 공개: 모든 사용자가 멤버인 스페이스. 켜면 그때 있는 사용자를 모두 넣고, 새로 가입한 사람도
    /// 들어온다(서비스가 넣는다). 멤버를 뺄 수 없고, 끌 수 없다 (켜기만 한다)
    @Column(name = "open_to_all", nullable = false)
    private boolean openToAll;

    @Version
    private long version;

    /// 만든 사람을 관리자(MANAGER)로 두고, 기본 스테이지(할 일·진행 중·완료)를 만든다.
    public static Space create(SpaceKey key, String name, String desc, UserId creator, Instant at) {
        Space space = new Space();
        space.id = SpaceId.generate();
        space.key = Guard.required(key, "스페이스 키가 필요합니다");
        space.name = Guard.text(name, "스페이스 이름이 필요합니다");
        space.desc = desc == null ? "" : desc;
        Guard.required(at, "생성 시각이 필요합니다");
        space.members.add(new SpaceMember(creator, SpaceRole.MANAGER));
        for (DefaultStage stage : DefaultStage.values()) {
            space.stages.add(Stage.of(stage.getName(), null, stage == DefaultStage.DONE));
        }
        space.registerEvent(new SpaceEvent.Created(space.id, space.key, creator, at));
        return space;
    }

    public void rename(String name) {
        requireActive();
        this.name = Guard.text(name, "스페이스 이름이 필요합니다");
    }

    public void describe(String desc) {
        requireActive();
        this.desc = desc == null ? "" : desc;
    }

    /// 스페이스를 보관한다. 보관하면 바꿀 수 없고, 노드도 쓸 수 없다 (노드 쓰기는 서비스가
    /// [#isArchived]로 막는다). 이미 보관됐으면 처음 시각을 유지한다.
    public void archive(Instant now) {
        if (archivedAt == null) {
            this.archivedAt = Guard.required(now, "보관 시각이 필요합니다");
        }
    }

    public void unarchive() {
        this.archivedAt = null;
    }

    public boolean isArchived() {
        return archivedAt != null;
    }

    private void requireActive() {
        Guard.check(!isArchived(), "보관된 스페이스는 바꿀 수 없습니다");
    }

    /// 키를 바꾼다. 이전 키는 keyHistory에 보관한다.
    /// 다른 스페이스가 쓰는(또는 썼던) 키인지는 호출하는 쪽이 저장소로 확인한다.
    public void changeKey(SpaceKey newKey, Instant at) {
        requireActive();
        Guard.required(newKey, "스페이스 키가 필요합니다");
        Guard.required(at, "시각이 필요합니다");
        if (newKey.equals(key)) {
            return;
        }
        SpaceKey previous = this.key;
        keyHistory.removeIf(h -> h.getOldKey().equals(newKey));
        keyHistory.add(new SpaceKeyHistory(previous));
        this.key = newKey;
        registerEvent(new SpaceEvent.KeyChanged(id, previous, newKey, at));
    }

    /// 멤버를 추가한다. 이미 멤버면 아무것도 하지 않는다 (역할도 바꾸지 않는다).
    public void addMember(UserId userId, SpaceRole role, Instant at) {
        requireActive();
        Guard.required(userId, "멤버 ID가 필요합니다");
        Guard.required(at, "시각이 필요합니다");
        if (!isMember(userId)) {
            members.add(new SpaceMember(userId, role));
            registerEvent(new SpaceEvent.MemberAdded(id, userId, at));
        }
    }

    /// 멤버의 역할을 바꾼다. 마지막 관리자는 MEMBER로 바꿀 수 없다.
    public void changeMemberRole(UserId userId, SpaceRole role) {
        requireActive();
        Guard.required(role, "스페이스 역할이 필요합니다");
        SpaceMember member = memberOf(userId);
        if (member.isManager() && role != SpaceRole.MANAGER) {
            requireAnotherManager(member);
        }
        member.changeRole(role);
    }

    /// 전체 공개로 바꾼다: users(지금 있는 사용자)를 일반 멤버(MEMBER)로 넣는다. 이미 멤버면 그대로다.
    /// 전체 공개는 끌 수 없다 (끄면 들어와 있는 사람을 어떻게 할지 정할 수 없어서).
    public void openToAll(Collection<UserId> users, Instant at) {
        requireActive();
        this.openToAll = true;
        (users == null ? List.<UserId>of() : users).forEach(user -> addMember(user, SpaceRole.MEMBER, at));
    }

    /// 멤버를 뺀다. 멤버가 아니면 NotFound, 마지막 멤버나 마지막 관리자면 거부한다.
    /// 전체 공개 스페이스에서는 뺄 수 없다 (나가기·내보내기 모두).
    public void removeMember(UserId userId, Instant at) {
        requireActive();
        Guard.required(at, "시각이 필요합니다");
        Guard.check(!openToAll, "전체 공개 스페이스에서는 멤버를 뺄 수 없습니다");
        SpaceMember member = memberOf(userId);
        Guard.check(members.size() > 1, "멤버는 한 명 이상이어야 합니다");
        if (member.isManager()) {
            requireAnotherManager(member);
        }
        members.remove(member);
        registerEvent(new SpaceEvent.MemberRemoved(id, userId, at));
    }

    public boolean isMember(UserId userId) {
        return members.stream().anyMatch(m -> m.getUserId().equals(userId));
    }

    public boolean isManager(UserId userId) {
        return members.stream().anyMatch(m -> m.getUserId().equals(userId) && m.isManager());
    }

    private SpaceMember memberOf(UserId userId) {
        return members.stream()
                .filter(m -> m.getUserId().equals(userId))
                .findFirst()
                .orElseThrow(() -> new DomainException.NotFound("스페이스 멤버가 아닙니다"));
    }

    private void requireAnotherManager(SpaceMember leaving) {
        Guard.check(members.stream().anyMatch(m -> m != leaving && m.isManager()),
                "관리자는 한 명 이상이어야 합니다");
    }

    /// 스테이지를 맨 뒤에 추가한다 (완료가 아닌 스테이지). 색은 팔레트 밖이면 버린다.
    public Stage addStage(String name, String color) {
        requireActive();
        Stage stage = Stage.of(name, color, false);
        stages.add(stage);
        return stage;
    }

    public void renameStage(StageId stageId, String name) {
        requireActive();
        stageOf(stageId).rename(name);
    }

    /// 스테이지 색을 바꾼다. null이거나 팔레트 밖이면 색을 지운다 (기본색 사용).
    public void recolorStage(StageId stageId, String color) {
        requireActive();
        stageOf(stageId).recolor(color);
    }

    /// 스테이지를 다른 자리로 옮긴다. toIndex는 옮긴 뒤의 위치 (0부터).
    public void moveStage(StageId stageId, int toIndex) {
        requireActive();
        Guard.check(toIndex >= 0 && toIndex < stages.size(), "스테이지 위치가 범위를 벗어났습니다");
        Stage stage = stageOf(stageId);
        stages.remove(stage);
        stages.add(toIndex, stage);
    }

    /// 스테이지를 지운다. 완료 스테이지는 하나 이상 남아야 하므로 마지막 완료 스테이지는 지울 수 없다
    /// (그래서 스테이지도 항상 한 개 이상 남는다). 그 스테이지의 노드는 호출하는 쪽이 옮겨야 한다.
    public void removeStage(StageId stageId) {
        requireActive();
        Stage stage = stageOf(stageId);
        Guard.check(!stage.isDone() || doneCount() > 1, "마지막 완료 스테이지는 지울 수 없습니다");
        stages.remove(stage);
    }

    /// 완료 스테이지로 정하거나 푼다. 완료 스테이지는 여러 개일 수 있고, 하나 이상은 남아야 한다.
    public void changeStageDone(StageId stageId, boolean done) {
        requireActive();
        Stage target = stageOf(stageId);
        if (!done && target.isDone()) {
            Guard.check(doneCount() > 1, "완료 스테이지는 하나 이상 있어야 합니다");
        }
        target.changeDone(done);
    }

    private long doneCount() {
        return stages.stream().filter(Stage::isDone).count();
    }

    public Optional<Stage> firstStage() {
        return stages.stream().findFirst();
    }

    private Stage stageOf(StageId stageId) {
        return findStage(stageId)
                .orElseThrow(() -> new DomainException.NotFound("스테이지를 찾을 수 없습니다"));
    }

    /// 완료된 노드를 다시 열 때 가는 스테이지: 첫 번째 다음의 미완료, 없으면 첫 스테이지
    public Stage reopenStage() {
        return stages.stream().skip(1).filter(s -> !s.isDone()).findFirst().orElse(firstStage().orElseThrow(() -> new DomainException.NotFound("스테이지를 찾을 수 없습니다")));
    }

    public Optional<Stage> findStage(StageId stageId) {
        return stages.stream().filter(s -> s.getId().equals(stageId)).findFirst();
    }

    public boolean isDoneStage(StageId stageId) {
        return findStage(stageId).map(Stage::isDone).orElse(false);
    }

    /// 이 키가 지금 키이거나 예전에 쓰던 키인가 (예전 표시 키 주소를 새 노드로 넘길 때)
    public boolean hasUsedKey(SpaceKey candidate) {
        return key.equals(candidate)
                || keyHistory.stream().anyMatch(h -> h.getOldKey().equals(candidate));
    }
}
