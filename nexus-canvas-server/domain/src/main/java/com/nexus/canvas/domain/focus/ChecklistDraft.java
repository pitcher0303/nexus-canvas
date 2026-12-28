package com.nexus.canvas.domain.focus;

/// 체크리스트를 통째로 바꿀 때 받는 한 줄. id가 있으면 같은 항목으로 보고, 없으면 새 항목이다.
public record ChecklistDraft(ChecklistItemId id, String text, boolean done) {
}
