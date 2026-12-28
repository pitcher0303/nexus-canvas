package com.nexus.canvas.domain.space;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexus.canvas.domain.common.Color;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import org.junit.jupiter.api.Test;

class SpaceStagesTest {

    private final Space space = Space.create(new SpaceKey("NX"), "넥서스", "", new UserId("u1"));

    private Stage stage(int index) {
        return space.getStages().get(index);
    }

    @Test
    void 스테이지를_맨_뒤에_추가한다() {
        Stage added = space.addStage("검토", "#5F7FC8");

        assertThat(space.getStages()).hasSize(4);
        assertThat(space.getStages().get(3)).isEqualTo(added);
        assertThat(added.done()).isFalse();
        assertThat(added.color()).isEqualTo(new Color("#5f7fc8"));
    }

    @Test
    void 이름을_바꾼다() {
        space.renameStage(stage(0).id(), "백로그");

        assertThat(stage(0).name()).isEqualTo("백로그");
        assertThatThrownBy(() -> space.renameStage(stage(0).id(), " "))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 색을_바꾸고_팔레트_밖이면_지운다() {
        space.recolorStage(stage(0).id(), "#5F7FC8");
        assertThat(stage(0).color()).isEqualTo(new Color("#5f7fc8"));

        space.recolorStage(stage(0).id(), "#123456");
        assertThat(stage(0).color()).isNull();
    }

    @Test
    void 스테이지를_다른_자리로_옮긴다() {
        Stage todo = stage(0);

        space.moveStage(todo.id(), 2);

        assertThat(space.getStages()).extracting(Stage::name).containsExactly("진행 중", "완료", "할 일");
        assertThatThrownBy(() -> space.moveStage(todo.id(), 3))
                .isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> space.moveStage(todo.id(), -1))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 없는_스테이지는_NotFound() {
        StageId unknown = StageId.generate();

        assertThatThrownBy(() -> space.renameStage(unknown, "x"))
                .isInstanceOf(DomainException.NotFound.class);
        assertThatThrownBy(() -> space.removeStage(unknown))
                .isInstanceOf(DomainException.NotFound.class);
    }

    @Test
    void 스테이지를_지운다() {
        Stage doing = stage(1);

        space.removeStage(doing.id());

        assertThat(space.getStages()).extracting(Stage::name).containsExactly("할 일", "완료");
    }

    @Test
    void 완료_스테이지는_지울_수_없다() {
        assertThatThrownBy(() -> space.removeStage(stage(2).id()))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 완료_스테이지를_다른_스테이지로_옮기면_전의_완료는_일반이_된다() {
        Stage doing = stage(1);

        space.markDoneStage(doing.id());

        assertThat(space.getStages()).filteredOn(Stage::done).containsExactly(stage(1));
        assertThat(space.isDoneStage(doing.id())).isTrue();
        assertThat(space.isDoneStage(stage(2).id())).isFalse();
    }

    @Test
    void 완료를_옮긴_뒤에는_전의_완료_스테이지를_지울_수_있다() {
        Stage oldDone = stage(2);
        space.markDoneStage(stage(1).id());

        space.removeStage(oldDone.id());

        assertThat(space.getStages()).extracting(Stage::name).containsExactly("할 일", "진행 중");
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
