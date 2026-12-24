package com.nexus.canvas.domain.space;

import static org.assertj.core.api.Assertions.assertThat;

import com.nexus.canvas.domain.identity.UserId;
import java.util.List;
import org.junit.jupiter.api.Test;

class SpaceReopenStageTest {

    private final Space space = Space.create(new SpaceKey("NX"), "넥서스", "", new UserId("u1"));

    @Test
    void 완료를_다시_열면_첫_번째_다음의_미완료_스테이지로_간다() {
        Stage doing = space.getStages().get(1);

        assertThat(space.reopenStage()).isEqualTo(doing);
    }

    @Test
    void 첫_번째_다음이_모두_완료면_첫_스테이지() {
        Stage first = Stage.of("처음", null, false);
        Stage done = Stage.of("끝", null, true);
        space.replaceStages(List.of(first, done));

        assertThat(space.reopenStage()).isEqualTo(first);
    }

    @Test
    void 완료_스테이지_여부를_ID로_확인한다() {
        Stage todo = space.getStages().get(0);
        Stage done = space.getStages().get(2);

        assertThat(space.isDoneStage(done.id())).isTrue();
        assertThat(space.isDoneStage(todo.id())).isFalse();
        assertThat(space.isDoneStage(StageId.generate())).isFalse();
    }
}
