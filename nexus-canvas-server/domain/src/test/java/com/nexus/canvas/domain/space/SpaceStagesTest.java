package com.nexus.canvas.domain.space;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexus.canvas.domain.common.Color;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import java.util.List;
import org.junit.jupiter.api.Test;

class SpaceStagesTest {

    private final Space space = Space.create(new SpaceKey("NX"), "넥서스", "", new UserId("u1"));

    @Test
    void 없어진_스테이지의_ID를_돌려준다() {
        Stage todo = space.getStages().get(0);
        Stage done = space.getStages().get(2);

        List<StageId> removed = space.replaceStages(List.of(todo, done));

        assertThat(removed).hasSize(1);
        assertThat(space.getStages()).containsExactly(todo, done);
    }

    @Test
    void 완료_스테이지는_정확히_하나여야_한다() {
        Stage a = Stage.of("a", null, false);
        Stage b = Stage.of("b", null, false);

        assertThatThrownBy(() -> space.replaceStages(List.of(a, b)))
                .isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> space.replaceStages(
                List.of(Stage.of("x", null, true), Stage.of("y", null, true))))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 스테이지는_한_개_이상() {
        assertThatThrownBy(() -> space.replaceStages(List.of()))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 팔레트_밖의_색은_버린다() {
        assertThat(Stage.of("a", "#123456", false).color()).isNull();
        assertThat(Stage.of("a", "#5F7FC8", false).color()).isEqualTo(new Color("#5f7fc8"));
    }

    @Test
    void 형식이_틀린_색도_예외_없이_버린다() {
        assertThat(Stage.of("a", "red", false).color()).isNull();
        assertThat(Stage.of("a", " ", false).color()).isNull();
    }
}
