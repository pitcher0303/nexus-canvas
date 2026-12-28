package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Color;
import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 스테이지(캔버스 칸). Space 안의 엔티티이고, 목록 순서가 곧 스테이지 순서다.
 * done 스테이지는 스페이스에 정확히 하나여야 한다 (Space가 지킨다).
 * 색은 팔레트(StageColors)에 있는 것만 남기고 아니면 null이다.
 * 바꾸는 메서드는 같은 패키지의 Space만 부른다.
 */
@Entity
@Table(name = "space_stages")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Stage {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private StageId id;

    @Column(nullable = false)
    private String name;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "color"))
    private Color color;

    @Column(nullable = false)
    private boolean done;

    /** 색은 글자로 받는다. 형식이 틀리거나 팔레트 밖이면 버린다. */
    public static Stage of(String name, String color, boolean done) {
        Stage stage = new Stage();
        stage.id = StageId.generate();
        stage.name = Guard.text(name, "스테이지 이름이 필요합니다");
        stage.color = StageColors.parse(color);
        stage.done = done;
        return stage;
    }

    void rename(String name) {
        this.name = Guard.text(name, "스테이지 이름이 필요합니다");
    }

    void recolor(String color) {
        this.color = StageColors.parse(color);
    }

    void changeDone(boolean done) {
        this.done = done;
    }
}
