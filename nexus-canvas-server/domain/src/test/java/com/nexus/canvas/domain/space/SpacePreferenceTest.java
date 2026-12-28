package com.nexus.canvas.domain.space;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import org.junit.jupiter.api.Test;

class SpacePreferenceTest {

    private final UserId user = new UserId("u1");
    private final SpaceId space = SpaceId.generate();

    @Test
    void 처음에는_즐겨찾기가_아니다() {
        assertThat(SpacePreference.of(user, space).isPinned()).isFalse();
    }

    @Test
    void 즐겨찾기를_켜고_끈다() {
        SpacePreference preference = SpacePreference.of(user, space);

        preference.changePinned(true);
        assertThat(preference.isPinned()).isTrue();

        preference.changePinned(false);
        assertThat(preference.isPinned()).isFalse();
    }

    @Test
    void 사용자와_스페이스가_필요하다() {
        assertThatThrownBy(() -> SpacePreference.of(null, space))
                .isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> SpacePreference.of(user, null))
                .isInstanceOf(DomainException.Invalid.class);
    }
}
