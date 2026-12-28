package com.nexus.canvas.domain.focus;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.Markdown;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.work.NodeId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 포커스 = 내 할 일 (애그리거트 루트). 본인만 읽고 쓴다.
///
/// - 한 사람이 쓰는 작은 묶음이라 `@Version`을 두지 않는다 (같은 포커스를 동시에 고칠 일이 거의 없다).
/// - 노드는 ID로만 참조한다. 노드가 지워져도 연결은 그대로다.
/// - 이벤트를 만들지 않는다 (남에게 알릴 일이 없다).
/// - 같은 날·같은 제목이 겹치는지는 저장소가 필요하므로 [FocusFactory]가 확인한다.
@Entity
@Table(name = "focuses", indexes = @Index(columnList = "owner_id, focus_date"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Focus {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private FocusId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "owner_id", nullable = false))
    private UserId ownerId;

    @Column(nullable = false)
    private String title;

    @Embedded
    private FocusPeriod period;

    @Column(nullable = false)
    private boolean done;

    /// 마크다운 메모. 없으면 null
    @Column(columnDefinition = "text")
    private String memo;

    @Getter(AccessLevel.NONE)
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "focus_id", nullable = false)
    @OrderColumn(name = "position")
    private final List<FocusNode> nodes = new ArrayList<>();

    @Getter(AccessLevel.NONE)
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "focus_id", nullable = false)
    @OrderColumn(name = "position")
    private final List<ChecklistItem> checklist = new ArrayList<>();

    /// 제목 속 노드 언급(`#[NX-12](id)`)도 연결에 넣는다. 만들 때는 [FocusFactory]를 쓴다.
    static Focus create(UserId ownerId, String title, FocusPeriod period, Collection<NodeId> nodeIds) {
        Focus focus = new Focus();
        focus.id = FocusId.generate();
        focus.ownerId = Guard.required(ownerId, "주인이 필요합니다");
        focus.title = Guard.text(title, "제목이 필요합니다");
        focus.period = Guard.required(period, "날짜가 필요합니다");
        focus.link(nodeIds);
        focus.link(referencedNodeIds(focus.title));
        return focus;
    }

    static List<NodeId> referencedNodeIds(String title) {
        return new Markdown(title).referencedNodeIds().stream().map(NodeId::new).toList();
    }

    /// 본인이 아니면 403. 서비스가 읽고 쓰기 전에 부른다.
    public void requireOwner(UserId actor) {
        if (!ownerId.equals(actor)) {
            throw new DomainException.Forbidden("내 포커스만 다룰 수 있습니다");
        }
    }

    public List<NodeId> getNodeIds() {
        return nodes.stream().map(FocusNode::getNodeId).toList();
    }

    public List<ChecklistItem> getChecklist() {
        return Collections.unmodifiableList(checklist);
    }

    /// 마지막 날이 오늘보다 앞선 미완료 포커스
    public boolean isOverdue(LocalDate today) {
        return !done && period.lastDay().isBefore(today);
    }

    public void rename(String title) {
        this.title = Guard.text(title, "제목이 필요합니다");
    }

    public void complete() {
        this.done = true;
    }

    public void reopen() {
        this.done = false;
    }

    /// 시작일만 옮긴다. 기간이면 길이를 유지한다.
    public void moveTo(LocalDate date) {
        this.period = period.movedTo(date);
    }

    /// 시작일과 끝을 같이 바꾼다. 끝이 시작일보다 늦지 않으면 하루짜리가 된다.
    public void changePeriod(LocalDate date, LocalDate end) {
        this.period = new FocusPeriod(date, end);
    }

    /// 메모를 바꾼다. 비어 있으면 메모를 지운다.
    public void changeMemo(String memo) {
        this.memo = memo == null || memo.isBlank() ? null : memo;
    }

    /// 노드를 더한다. 이미 연결된 것은 건너뛴다.
    public void link(Collection<NodeId> nodeIds) {
        if (nodeIds == null) {
            return;
        }
        Set<NodeId> linked = new LinkedHashSet<>(getNodeIds());
        for (NodeId nodeId : nodeIds) {
            if (linked.add(Guard.required(nodeId, "노드가 필요합니다"))) {
                nodes.add(new FocusNode(nodeId));
            }
        }
    }

    /// 연결을 주어진 노드들로 바꾼다 (중복은 하나로).
    public void replaceNodes(Collection<NodeId> nodeIds) {
        Set<NodeId> target = new LinkedHashSet<>(nodeIds == null ? List.of() : nodeIds);
        nodes.removeIf(node -> !target.contains(node.getNodeId()));
        link(target);
    }

    /// 체크리스트를 통째로 바꾼다. 글이 빈 줄은 뺀다.
    /// 이미 있는 id는 같은 항목으로 보고 내용만 고친다. 없거나 모르는 id는 새 항목이 된다(id는 서버가 새로 만든다).
    public void replaceChecklist(List<ChecklistDraft> drafts) {
        Map<ChecklistItemId, ChecklistItem> existing = checklist.stream()
                .collect(Collectors.toMap(ChecklistItem::getId, Function.identity()));
        Set<ChecklistItemId> reused = new HashSet<>();
        List<ChecklistItem> next = new ArrayList<>();
        for (ChecklistDraft draft : drafts == null ? List.<ChecklistDraft>of() : drafts) {
            if (draft.text() == null || draft.text().isBlank()) {
                continue;
            }
            ChecklistItem item = draft.id() == null ? null : existing.get(draft.id());
            if (item != null && reused.add(item.getId())) {
                item.update(draft.text(), draft.done());
                next.add(item);
            } else {
                next.add(new ChecklistItem(ChecklistItemId.generate(), draft.text(), draft.done()));
            }
        }
        checklist.clear();
        checklist.addAll(next);
    }
}
