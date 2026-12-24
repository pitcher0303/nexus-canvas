package com.nexus.canvas.domain.work;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.space.SpaceKey;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class NodeValueTest {

    @Test
    void 시작이_마감보다_늦으면_마감을_시작에_맞춘다() {
        NodePeriod period = new NodePeriod(LocalDate.of(2026, 5, 10), LocalDate.of(2026, 5, 3));

        assertThat(period.due()).isEqualTo(LocalDate.of(2026, 5, 10));
    }

    @Test
    void 시작이나_마감_한쪽만_있어도_된다() {
        assertThat(new NodePeriod(LocalDate.of(2026, 5, 1), null).due()).isNull();
        assertThat(NodePeriod.none().isEmpty()).isTrue();
    }

    @Test
    void 표시_키를_읽는다() {
        NodeKey key = NodeKey.parse("NX-104");

        assertThat(key.spaceKey()).isEqualTo(new SpaceKey("NX"));
        assertThat(key.number()).isEqualTo(104);
        assertThat(key).hasToString("NX-104");
    }

    @Test
    void 표시_키_형식이_아니면_거부한다() {
        assertThatThrownBy(() -> NodeKey.parse("nx-104")).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> NodeKey.parse("NX104")).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> NodeKey.parse("NX-0")).isInstanceOf(DomainException.Invalid.class);
    }
}
