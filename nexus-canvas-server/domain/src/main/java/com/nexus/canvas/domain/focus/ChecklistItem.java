package com.nexus.canvas.domain.focus;

import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 포커스 체크리스트의 한 줄. Focus 안의 엔티티이고 순서는 Focus가 정한다.
@Entity
@Table(name = "focus_checklist_items")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ChecklistItem {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private ChecklistItemId id;

    @Column(nullable = false)
    private String text;

    @Column(nullable = false)
    private boolean done;

    ChecklistItem(ChecklistItemId id, String text, boolean done) {
        this.id = Guard.required(id, "항목 ID가 필요합니다");
        this.text = Guard.text(text, "항목 내용이 필요합니다");
        this.done = done;
    }

    void update(String text, boolean done) {
        this.text = Guard.text(text, "항목 내용이 필요합니다");
        this.done = done;
    }
}
