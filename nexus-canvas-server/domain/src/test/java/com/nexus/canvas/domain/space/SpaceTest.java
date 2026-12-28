package com.nexus.canvas.domain.space;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import org.junit.jupiter.api.Test;

class SpaceTest {

    private final UserId creator = new UserId("u1");

    private Space space() {
        return Space.create(new SpaceKey("NX"), "넥서스", "", creator);
    }

    @Test
    void 만들면_기본_스테이지_셋과_만든_사람_멤버() {
        Space space = space();

        assertThat(space.getStages()).extracting(Stage::name).containsExactly("할 일", "진행 중", "완료");
        assertThat(space.getStages()).filteredOn(Stage::done).hasSize(1);
        assertThat(space.isMember(creator)).isTrue();
    }

    @Test
    void 키를_바꾸면_예전_키를_보관한다() {
        Space space = space();

        space.changeKey(new SpaceKey("NXS"));

        assertThat(space.getKey()).isEqualTo(new SpaceKey("NXS"));
        assertThat(space.getKeyHistory()).containsExactly(new SpaceKey("NX"));
        assertThat(space.hasUsedKey(new SpaceKey("NX"))).isTrue();
    }

    @Test
    void 스페이스_키는_영문_대문자_2에서_5자() {
        assertThatThrownBy(() -> new SpaceKey("n")).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> new SpaceKey("nx")).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> new SpaceKey("ABCDEF")).isInstanceOf(DomainException.Invalid.class);
        assertThat(new SpaceKey("AB").nodeKey(104)).isEqualTo("AB-104");
    }

    @Test
    void 멤버를_추가하고_이미_멤버면_그대로_둔다() {
        Space space = space();

        space.addMember(new UserId("u2"));
        space.addMember(new UserId("u2"));

        assertThat(space.getMembers()).containsExactlyInAnyOrder(creator, new UserId("u2"));
    }

    @Test
    void 멤버를_뺀다() {
        Space space = space();
        space.addMember(new UserId("u2"));

        space.removeMember(creator);

        assertThat(space.isMember(creator)).isFalse();
        assertThat(space.isMember(new UserId("u2"))).isTrue();
    }

    @Test
    void 마지막_멤버는_뺄_수_없다() {
        assertThatThrownBy(() -> space().removeMember(creator))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 멤버가_아닌_사람을_빼면_NotFound() {
        assertThatThrownBy(() -> space().removeMember(new UserId("outsider")))
                .isInstanceOf(DomainException.NotFound.class);
    }
}
