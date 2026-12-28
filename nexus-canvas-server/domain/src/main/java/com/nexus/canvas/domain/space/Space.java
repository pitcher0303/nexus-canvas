package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.*;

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

    /**
     * 예전 키. 예전 표시 키(OLD-104)로 들어오는 주소·검색을 넘기는 데 쓴다
     */
    @ElementCollection
    @CollectionTable(name = "space_key_history", joinColumns = @JoinColumn(name = "space_id"))
    @AttributeOverride(name = "value", column = @Column(name = "old_key", nullable = false))
    private List<SpaceKey> keyHistory = new ArrayList<>();

    @Column(nullable = false)
    private String name;

    /**
     * 마크다운 설명
     */
    @Column(name = "description", columnDefinition = "text")
    private String desc;

    @ElementCollection
    @CollectionTable(name = "space_members", joinColumns = @JoinColumn(name = "space_id"))
    @AttributeOverride(name = "value", column = @Column(name = "user_id", nullable = false))
    private Set<UserId> members = new LinkedHashSet<>();

    /**
     * 목록 순서가 곧 스테이지 순서
     */
    @ElementCollection
    @CollectionTable(name = "space_stages", joinColumns = @JoinColumn(name = "space_id"))
    @OrderColumn(name = "position")
    private List<Stage> stages = new ArrayList<>();

    @Version
    private long version;

    /**
     * 만든 사람을 멤버로 두고, 기본 스테이지(할 일·진행 중·완료)를 만든다.
     */
    public static Space create(SpaceKey key, String name, String desc, UserId creator) {
        Space space = new Space();
        space.id = SpaceId.generate();
        space.key = Guard.required(key, "스페이스 키가 필요합니다");
        space.name = Guard.text(name, "스페이스 이름이 필요합니다");
        space.desc = desc == null ? "" : desc;
        space.members.add(Guard.required(creator, "만든 사람이 필요합니다"));
        Arrays.stream(DefaultStage.values()).forEach(stage -> space.stages.add(Stage.of(stage.getName(), null, false)));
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

    /**
     * 멤버를 추가한다. 이미 멤버면 아무것도 하지 않는다.
     */
    public void addMember(UserId userId) {
        members.add(Guard.required(userId, "멤버 ID가 필요합니다"));
    }

    /**
     * 멤버를 뺀다. 멤버가 아니면 NotFound, 마지막 멤버면 거부한다.
     */
    public void removeMember(UserId userId) {
        if (!members.contains(userId)) {
            throw new DomainException.NotFound("스페이스 멤버가 아닙니다");
        }
        Guard.check(members.size() > 1, "멤버는 한 명 이상이어야 합니다");
        members.remove(userId);
    }

    public boolean isMember(UserId userId) {
        return members.contains(userId);
    }

    /**
     * 스테이지를 맨 뒤에 추가한다 (완료가 아닌 스테이지). 색은 팔레트 밖이면 버린다.
     */
    public Stage addStage(String name, String color) {
        Stage stage = Stage.of(name, color, false);
        stages.add(stage);
        return stage;
    }

    public void renameStage(StageId stageId, String name) {
        int index = indexOfStage(stageId);
        stages.set(index, stages.get(index).withName(name));
    }

    /**
     * 스테이지 색을 바꾼다. null이거나 팔레트 밖이면 색을 지운다 (기본색 사용).
     */
    public void recolorStage(StageId stageId, String color) {
        int index = indexOfStage(stageId);
        stages.set(index, stages.get(index).withColor(color));
    }

    /**
     * 스테이지를 다른 자리로 옮긴다. toIndex는 옮긴 뒤의 위치 (0부터).
     */
    public void moveStage(StageId stageId, int toIndex) {
        Guard.check(toIndex >= 0 && toIndex < stages.size(), "스테이지 위치가 범위를 벗어났습니다");
        Stage stage = stages.remove(indexOfStage(stageId));
        stages.add(toIndex, stage);
    }

    /**
     * 스테이지를 지운다. 완료 스테이지는 지울 수 없다 (완료를 다른 스테이지로 바꾼 뒤에 지운다.
     * 그래서 스테이지는 항상 한 개 이상 남는다). 그 스테이지의 노드는 호출하는 쪽이
     * firstStage()로 옮겨야 한다.
     */
    public void removeStage(StageId stageId) {
        int index = indexOfStage(stageId);
        Guard.check(!stages.get(index).done(), "완료 스테이지는 지울 수 없습니다");
        stages.remove(index);
    }

    /**
     * 이 스테이지를 완료 스테이지로 정한다. 지금의 완료 스테이지는 일반 스테이지가 된다.
     */
    public void markDoneStage(StageId stageId) {
        int target = indexOfStage(stageId);
        for (int i = 0; i < stages.size(); i++) {
            stages.set(i, stages.get(i).withDone(i == target));
        }
    }

    public Stage firstStage() {
        return stages.get(0);
    }

    private int indexOfStage(StageId stageId) {
        for (int i = 0; i < stages.size(); i++) {
            if (stages.get(i).id().equals(stageId)) {
                return i;
            }
        }
        throw new DomainException.NotFound("스테이지를 찾을 수 없습니다");
    }

    /**
     * 완료된 노드를 다시 열 때 가는 스테이지: 첫 번째 다음의 미완료, 없으면 첫 스테이지
     */
    public Stage reopenStage() {
        return stages.stream().skip(1).filter(s -> !s.done()).findFirst().orElse(firstStage());
    }

    public Optional<Stage> findStage(StageId stageId) {
        return stages.stream().filter(s -> s.id().equals(stageId)).findFirst();
    }

    public boolean isDoneStage(StageId stageId) {
        return findStage(stageId).map(Stage::done).orElse(false);
    }

    /**
     * 이 키가 지금 키이거나 예전에 쓰던 키인가 (예전 표시 키 주소를 새 노드로 넘길 때)
     */
    public boolean hasUsedKey(SpaceKey candidate) {
        return key.equals(candidate) || keyHistory.contains(candidate);
    }
}
