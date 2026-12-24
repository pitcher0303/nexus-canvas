package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.StageId;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * 노드 (애그리거트 루트). 업무 단위(티켓)이고 트리 구조다.
 * 여러 노드에 걸친 규칙(순서 다시 매기기, 상위 재오픈, 삭제 등)은 NodeTree 도메인 서비스가 한다.
 * 진행률·스프린트는 저장하지 않고 조회 때 계산한다.
 */
@Entity
@Table(name = "nodes",
        uniqueConstraints = @UniqueConstraint(columnNames = {"space_id", "number"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Node {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private NodeId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "space_id", nullable = false))
    private SpaceId spaceId;

    /**
     * 스페이스 안 번호. 표시 키 = 스페이스 키 + "-" + number
     */
    @Column(nullable = false)
    private int number;

    /**
     * null = 루트 노드
     */
    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "parent_id"))
    private NodeId parentId;

    /**
     * 같은 상위 안 형제 순서 (0부터). order는 SQL 예약어라 컬럼 이름을 따로 둔다
     */
    @Column(name = "sort_order", nullable = false)
    private int order;

    @Column(nullable = false)
    private String title;

    @Column(name = "description", columnDefinition = "text")
    private String desc;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "stage_id", nullable = false))
    private StageId stageId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "assignee_id", nullable = false))
    private UserId assigneeId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Priority priority;

    @Embedded
    @Getter(AccessLevel.NONE)
    private NodePeriod period;

    /**
     * 이 노드를 만들게 된 메시지 (채팅 /node 등). 그 밖의 방법으로 만들면 null
     */
    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "origin_message_id"))
    private MessageId originMessageId;

    /**
     * 소프트 삭제. 값이 있으면 삭제된 노드
     */
    private Instant deletedAt;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "deleted_by"))
    private UserId deletedBy;

    @Version
    private long version;

    /**
     * 새 노드. 번호는 NodeSequence에서, 순서는 NodeTree가 정해서 넘긴다.
     */
    public static Node create(NodeDraft draft, int number, int order) {
        Guard.check(number > 0, "노드 번호는 1 이상입니다");
        Guard.check(order >= 0, "순서는 0 이상입니다");
        Node node = new Node();
        node.id = NodeId.generate();
        node.spaceId = Guard.required(draft.spaceId(), "스페이스가 필요합니다");
        node.number = number;
        node.parentId = draft.parentId();
        node.order = order;
        node.title = Guard.text(draft.title(), "제목이 필요합니다");
        node.desc = draft.desc() == null ? "" : draft.desc();
        node.stageId = Guard.required(draft.stageId(), "스테이지가 필요합니다");
        node.assigneeId = Guard.required(draft.assigneeId(), "담당자가 필요합니다");
        node.priority = draft.priority() == null ? Priority.MID : draft.priority();
        node.period = draft.period() == null ? NodePeriod.none() : draft.period();
        node.originMessageId = draft.originMessageId();
        return node;
    }

    public NodePeriod getPeriod() {
        return period == null ? NodePeriod.none() : period;
    }

    public boolean isRoot() {
        return parentId == null;
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }

    public void retitle(String title) {
        this.title = Guard.text(title, "제목이 필요합니다");
    }

    public void describe(String desc) {
        this.desc = desc == null ? "" : desc;
    }

    public void assign(UserId assigneeId) {
        this.assigneeId = Guard.required(assigneeId, "담당자가 필요합니다");
    }

    public void prioritize(Priority priority) {
        this.priority = Guard.required(priority, "우선순위가 필요합니다");
    }

    public void changeStage(StageId stageId) {
        this.stageId = Guard.required(stageId, "스테이지가 필요합니다");
    }

    /**
     * 기간을 바꾼다 (시작이 마감보다 늦으면 NodePeriod가 마감을 시작에 맞춘다).
     */
    public void changePeriod(NodePeriod period) {
        this.period = period == null ? NodePeriod.none() : period;
    }

    /**
     * 상위와 형제 순서를 바꾼다. 형제 순서를 다시 매기는 일은 NodeTree가 한다.
     */
    public void placeAt(NodeId parentId, int order) {
        Guard.check(order >= 0, "순서는 0 이상입니다");
        Guard.check(!id.equals(parentId), "자기 자신 밑에 둘 수 없습니다");
        this.parentId = parentId;
        this.order = order;
    }

    /**
     * 소프트 삭제. 되살릴 때 쓰도록 parentId와 order는 그대로 둔다.
     */
    public void softDelete(UserId by, Instant at) {
        this.deletedBy = Guard.required(by, "삭제한 사람이 필요합니다");
        this.deletedAt = Guard.required(at, "삭제 시각이 필요합니다");
    }

    public void restore() {
        this.deletedAt = null;
        this.deletedBy = null;
    }
}
