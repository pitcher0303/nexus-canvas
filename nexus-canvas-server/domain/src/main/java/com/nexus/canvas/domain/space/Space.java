package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 스페이스 (애그리거트 루트). 노드·채널·스프린트를 묶는다. 키는 바꿀 수 있다.
 */
@Entity
@Table(name = "spaces", uniqueConstraints = @UniqueConstraint(columnNames = "space_key"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Space {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private SpaceId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "space_key", nullable = false))
    private SpaceKey key;

    /** 예전 키. 예전 표시 키(OLD-104)로 들어오는 주소·검색을 넘기는 데 쓴다 */
    @ElementCollection
    @CollectionTable(name = "space_key_history", joinColumns = @JoinColumn(name = "space_id"))
    @AttributeOverride(name = "value", column = @Column(name = "old_key", nullable = false))
    private List<SpaceKey> keyHistory = new ArrayList<>();

    @Column(nullable = false)
    private String name;

    /** 마크다운 설명 */
    @Column(name = "description", columnDefinition = "text")
    private String desc;

    @ElementCollection
    @CollectionTable(name = "space_members", joinColumns = @JoinColumn(name = "space_id"))
    private Set<SpaceMember> members = new LinkedHashSet<>();

    /** 목록 순서가 곧 스테이지 순서 */
    @ElementCollection
    @CollectionTable(name = "space_stages", joinColumns = @JoinColumn(name = "space_id"))
    @OrderColumn(name = "position")
    private List<Stage> stages = new ArrayList<>();

    @Version
    private long version;

    /** 만든 사람을 멤버로 두고, 기본 스테이지(할 일·진행 중·완료)를 만든다. */
    public static Space create(SpaceKey key, String name, String desc, UserId creator) {
        Space space = new Space();
        space.id = SpaceId.generate();
        space.key = Guard.required(key, "스페이스 키가 필요합니다");
        space.name = Guard.text(name, "스페이스 이름이 필요합니다");
        space.desc = desc == null ? "" : desc;
        space.members.add(new SpaceMember(Guard.required(creator, "만든 사람이 필요합니다"), false));
        space.stages.add(Stage.of("할 일", null, false));
        space.stages.add(Stage.of("진행 중", null, false));
        space.stages.add(Stage.of("완료", null, true));
        return space;
    }

    public void rename(String name) {
        this.name = Guard.text(name, "스페이스 이름이 필요합니다");
    }

    public void describe(String desc) {
        this.desc = desc == null ? "" : desc;
    }

    /**
     * 키를 바꾼다. 이전 키는 keyHistory에 보관한다.
     * 다른 스페이스가 쓰는(또는 썼던) 키인지는 호출하는 쪽이 저장소로 확인한다.
     */
    public void changeKey(SpaceKey newKey) {
        Guard.required(newKey, "스페이스 키가 필요합니다");
        if (newKey.equals(key)) {
            return;
        }
        keyHistory.remove(newKey);
        keyHistory.add(key);
        this.key = newKey;
    }

    /** 멤버를 통째로 바꾼다. 남는 멤버의 즐겨찾기는 유지한다. 한 명 이상이어야 한다. */
    public void replaceMembers(Collection<UserId> userIds) {
        Guard.check(userIds != null && !userIds.isEmpty(), "멤버는 한 명 이상이어야 합니다");
        Set<SpaceMember> next = new LinkedHashSet<>();
        for (UserId userId : userIds) {
            boolean pinned = members.stream()
                    .anyMatch(m -> m.userId().equals(userId) && m.pinned());
            next.add(new SpaceMember(userId, pinned));
        }
        members.clear();
        members.addAll(next);
    }

    /** 사용자별 즐겨찾기. 멤버가 아니면 즐겨찾기할 수 없다. */
    public void pin(UserId userId, boolean pinned) {
        SpaceMember member = members.stream()
                .filter(m -> m.userId().equals(userId))
                .findFirst()
                .orElseThrow(() -> new DomainException.Forbidden("스페이스 멤버가 아닙니다"));
        members.remove(member);
        members.add(member.withPinned(pinned));
    }

    public boolean isMember(UserId userId) {
        return members.stream().anyMatch(m -> m.userId().equals(userId));
    }

    public boolean isPinnedBy(UserId userId) {
        return members.stream().anyMatch(m -> m.userId().equals(userId) && m.pinned());
    }

    /**
     * 스테이지를 통째로 바꾼다. 한 개 이상, done 스테이지는 정확히 하나, ID는 겹치지 않는다.
     * 없어진 스테이지의 ID를 돌려준다 (그 스테이지의 노드는 첫 스테이지로 옮겨야 한다).
     */
    public List<StageId> replaceStages(List<Stage> next) {
        Guard.check(next != null && !next.isEmpty(), "스테이지는 한 개 이상이어야 합니다");
        Guard.check(next.stream().filter(Stage::done).count() == 1,
                "완료 스테이지는 정확히 하나여야 합니다");
        Guard.check(next.stream().map(Stage::id).distinct().count() == next.size(),
                "스테이지 ID가 겹칩니다");
        List<StageId> kept = next.stream().map(Stage::id).toList();
        List<StageId> removed = stages.stream().map(Stage::id)
                .filter(id -> !kept.contains(id)).toList();
        stages.clear();
        stages.addAll(next);
        return removed;
    }

    public Stage firstStage() {
        return stages.get(0);
    }

    /** 완료된 노드를 다시 열 때 가는 스테이지: 첫 번째 다음의 미완료, 없으면 첫 스테이지 */
    public Stage reopenStage() {
        return stages.stream().skip(1).filter(s -> !s.done()).findFirst().orElse(firstStage());
    }

    public Optional<Stage> findStage(StageId stageId) {
        return stages.stream().filter(s -> s.id().equals(stageId)).findFirst();
    }

    public boolean isDoneStage(StageId stageId) {
        return findStage(stageId).map(Stage::done).orElse(false);
    }

    /** 이 키가 지금 키이거나 예전에 쓰던 키인가 (예전 표시 키 주소를 새 노드로 넘길 때) */
    public boolean hasUsedKey(SpaceKey candidate) {
        return key.equals(candidate) || keyHistory.contains(candidate);
    }
}
