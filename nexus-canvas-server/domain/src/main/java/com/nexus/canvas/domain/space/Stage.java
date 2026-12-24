package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/**
 * 스테이지(노드 보드 컬럼). 목록 순서가 곧 스테이지 순서다.
 * done 스테이지는 스페이스에 정확히 하나여야 한다 (Space가 검사한다).
 */
@Embeddable
public record Stage(
        @AttributeOverride(name = "value", column = @Column(name = "stage_id", nullable = false))
        StageId id,
        @Column(name = "stage_name", nullable = false) String name,
        @Column(name = "stage_color") String color,
        @Column(name = "done", nullable = false) boolean done) {

    public Stage {
        Guard.required(id, "스테이지 ID가 필요합니다");
        name = Guard.text(name, "스테이지 이름이 필요합니다");
        color = StageColors.sanitize(color);
    }

    public static Stage of(String name, String color, boolean done) {
        return new Stage(StageId.generate(), name, color, done);
    }
}
