package com.nexus.canvas.domain.identity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexus.canvas.domain.common.DomainException;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class PasswordResetTokenTest {

    private static final Instant NOW = Instant.parse("2026-12-24T00:00:00Z");

    private PasswordResetToken token() {
        return PasswordResetToken.issue(UserId.generate(), "hash", NOW);
    }

    @Test
    void 발급_한_시간_뒤에_만료된다() {
        PasswordResetToken token = token();

        assertThat(token.isUsable(NOW.plusSeconds(3599))).isTrue();
        assertThat(token.isUsable(NOW.plusSeconds(3600))).isFalse();
    }

    @Test
    void 한_번만_쓸_수_있다() {
        PasswordResetToken token = token();
        token.use(NOW.plusSeconds(10));

        assertThat(token.isUsed()).isTrue();
        assertThatThrownBy(() -> token.use(NOW.plusSeconds(20)))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 만료된_토큰은_쓸_수_없다() {
        assertThatThrownBy(() -> token().use(NOW.plusSeconds(3600)))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 해시가_비면_거부한다() {
        assertThatThrownBy(() -> PasswordResetToken.issue(UserId.generate(), " ", NOW))
                .isInstanceOf(DomainException.Invalid.class);
    }
}
