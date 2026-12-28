package com.nexus.canvas.domain.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class ColorTest {

    @Test
    void 소문자로_맞추고_앞뒤_공백을_뗀다() {
        assertThat(new Color(" #FF7A59 ").value()).isEqualTo("#ff7a59");
    }

    @Test
    void 대소문자만_다른_색은_같다() {
        assertThat(new Color("#ABCDEF")).isEqualTo(new Color("#abcdef"));
    }

    @Test
    void rrggbb_형식이_아니면_거부한다() {
        assertThatThrownBy(() -> new Color("red")).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> new Color("#fff")).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> new Color("ff7a59")).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> new Color("#gg7a59")).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> new Color(null)).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> new Color(" ")).isInstanceOf(DomainException.Invalid.class);
    }
}
