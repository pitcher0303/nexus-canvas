package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Color;
import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/**
 * 스테이지(노드 보드 컬럼). 목록 순서가 곧 스테이지 순서다.
 * done 스테이지는 스페이스에 정확히 하나여야 한다 (Space가 검사한다).
 * 색은 팔레트(StageColors)에 있는 것만 남기고 아니면 null이다.
 */
@Embeddable
public record Stage(
        @AttributeOverride(name = "value", column = @Column(name = "stage_id", nullable = false))
        StageId id,
        @Column(name = "stage_name", nullable = false) String name,
        @AttributeOverride(name = "value", column = @Column(name = "stage_color"))
        Color color,
        @Column(name = "done", nullable = false) boolean done) {

    public Stage {
        Guard.required(id, "스테이지 ID가 필요합니다");
        name = Guard.text(name, "스테이지 이름이 필요합니다");
        color = StageColors.sanitize(color);
    }

    /** 색은 글자로 받는다. 형식이 틀리거나 팔레트 밖이면 버린다. */
    public static Stage of(String name, String color, boolean done) {
        return new Stage(StageId.generate(), name, StageColors.parse(color), done);
    }

    public Stage withName(String newName) {
        return new Stage(id, newName, color, done);
    }

    /** 형식이 틀리거나 팔레트 밖이면 색을 지운다 (of와 같다). */
    public Stage withColor(String raw) {
        return new Stage(id, name, StageColors.parse(raw), done);
    }

    public Stage withDone(boolean value) {
        return new Stage(id, name, color, value);
    }
}
