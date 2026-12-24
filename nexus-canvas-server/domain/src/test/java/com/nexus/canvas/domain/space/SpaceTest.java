package com.nexus.canvas.domain.space;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import java.util.List;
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
    void 멤버는_한_명_이상이어야_한다() {
        assertThatThrownBy(() -> space().replaceMembers(List.of()))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 멤버를_바꿔도_남는_멤버의_즐겨찾기는_유지된다() {
        Space space = space();
        space.pin(creator, true);

        space.replaceMembers(List.of(creator, new UserId("u2")));

        assertThat(space.isPinnedBy(creator)).isTrue();
        assertThat(space.isPinnedBy(new UserId("u2"))).isFalse();
    }

    @Test
    void 멤버가_아니면_즐겨찾기할_수_없다() {
        assertThatThrownBy(() -> space().pin(new UserId("outsider"), true))
                .isInstanceOf(DomainException.Forbidden.class);
    }
}
