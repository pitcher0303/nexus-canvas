package com.nexus.canvas.application.focus;

import com.nexus.canvas.domain.focus.ChecklistItem;
import com.nexus.canvas.domain.focus.ChecklistItemId;
import com.nexus.canvas.domain.focus.Focus;
import com.nexus.canvas.domain.focus.FocusId;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.work.NodeId;
import java.time.LocalDate;
import java.util.List;

/// 포커스(내 할 일) 한 줄. `end`가 null이면 하루짜리다 (끝은 `end ?? date`).
/// 연결한 노드는 ID로만 담는다 (삭제된 노드도 그대로 남아 있다).
public record FocusView(
        FocusId id,
        UserId ownerId,
        String title,
        LocalDate date,
        LocalDate end,
        boolean done,
        List<NodeId> nodeIds,
        String memo,
        List<ChecklistItemView> checklist) {

    public record ChecklistItemView(ChecklistItemId id, String text, boolean done) {

        static ChecklistItemView of(ChecklistItem item) {
            return new ChecklistItemView(item.getId(), item.getText(), item.isDone());
        }
    }

    public static FocusView of(Focus focus) {
        return new FocusView(focus.getId(), focus.getOwnerId(), focus.getTitle(), focus.getPeriod().date(),
                focus.getPeriod().end(), focus.isDone(), focus.getNodeIds(), focus.getMemo(),
                focus.getChecklist().stream().map(ChecklistItemView::of).toList());
    }
}
