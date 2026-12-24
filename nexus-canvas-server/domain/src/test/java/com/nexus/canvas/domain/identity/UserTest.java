package com.nexus.canvas.domain.identity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexus.canvas.domain.common.DomainException;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class UserTest {

    private static final Instant NOW = Instant.parse("2026-12-24T00:00:00Z");

    private User passwordUser() {
        return User.registerWithPassword(new LoginId("probe"), "Probe@Example.com", "프로브", "hash", NOW);
    }

    private User identityUser() {
        return User.registerWithIdentity(new LoginId("probe"), "p@x.com", "프로브", "kc", "sub-1", NOW);
    }

    @Test
    void 가입하면_USER이고_이메일은_소문자() {
        User user = passwordUser();

        assertThat(user.getRole()).isEqualTo(Role.USER);
        assertThat(user.getEmail()).isEqualTo("probe@example.com");
        assertThat(user.isActive()).isTrue();
        assertThat(user.getColor()).isNull();
    }

    @Test
    void 로그인아이디는_소문자로_바꾸고_형식을_검사한다() {
        assertThat(new LoginId("Probe.01").value()).isEqualTo("probe.01");
        assertThatThrownBy(() -> new LoginId("ab")).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> new LoginId("a".repeat(21))).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> new LoginId("한글아이디")).isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 이메일이_비어_있으면_거부한다() {
        assertThatThrownBy(() -> User.registerWithPassword(new LoginId("probe"), " ", "이름", "h", NOW))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 비밀번호만_있으면_비밀번호를_해제할_수_없다() {
        assertThatThrownBy(() -> passwordUser().removePassword())
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 외부_계정을_연결하면_비밀번호를_해제할_수_있다() {
        User user = passwordUser();
        user.linkIdentity("kc", "sub-1", NOW);

        user.removePassword();

        assertThat(user.hasPassword()).isFalse();
        assertThat(user.hasIdentity("kc", "sub-1")).isTrue();
    }

    @Test
    void 같은_외부_계정은_두_번_연결되지_않는다() {
        User user = identityUser();
        user.linkIdentity("kc", "sub-1", NOW.plusSeconds(10));

        assertThat(user.getIdentities()).hasSize(1);
    }

    @Test
    void 마지막_외부_계정은_해제할_수_없다() {
        assertThatThrownBy(() -> identityUser().unlinkIdentity("kc", "sub-1"))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 비밀번호가_있으면_외부_계정을_해제할_수_있다() {
        User user = passwordUser();
        user.linkIdentity("kc", "sub-1", NOW);

        user.unlinkIdentity("kc", "sub-1");

        assertThat(user.getIdentities()).isEmpty();
    }

    @Test
    void 연결_안_된_외부_계정_해제는_404() {
        assertThatThrownBy(() -> passwordUser().unlinkIdentity("kc", "none"))
                .isInstanceOf(DomainException.NotFound.class);
    }

    @Test
    void 비활성이면_로그인할_수_없고_재활성하면_된다() {
        User user = passwordUser();

        user.deactivate(NOW);
        assertThat(user.canLogin()).isFalse();

        user.reactivate();
        assertThat(user.canLogin()).isTrue();
    }

    @Test
    void 비활성_시각은_처음_값을_유지한다() {
        User user = passwordUser();
        user.deactivate(NOW);

        user.deactivate(NOW.plusSeconds(60));

        assertThat(user.getDeactivatedAt()).isEqualTo(NOW);
    }

    @Test
    void 색은_rrggbb만_받고_비우면_없음() {
        User user = passwordUser();

        user.changeColor("#FF7A59");
        assertThat(user.getColor()).isEqualTo("#ff7a59");

        assertThatThrownBy(() -> user.changeColor("red")).isInstanceOf(DomainException.Invalid.class);

        user.changeColor(null);
        assertThat(user.getColor()).isNull();
    }

    @Test
    void 시스템_관리자는_역할을_바꾸거나_비활성화할_수_없다() {
        User user = passwordUser();
        user.designateSystemAdmin();

        assertThat(user.isSystemAdmin()).isTrue();
        assertThat(user.isAdmin()).isTrue();
        assertThatThrownBy(() -> user.changeRole(Role.USER)).isInstanceOf(DomainException.Invalid.class);
        assertThatThrownBy(() -> user.deactivate(NOW)).isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 시스템_관리자는_changeRole로_만들_수_없다() {
        assertThatThrownBy(() -> passwordUser().changeRole(Role.SYSTEM_ADMIN))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 일반_사용자는_ADMIN과_USER를_오갈_수_있다() {
        User user = passwordUser();

        user.changeRole(Role.ADMIN);
        assertThat(user.isAdmin()).isTrue();
        assertThat(user.isSystemAdmin()).isFalse();

        user.changeRole(Role.USER);
        assertThat(user.isAdmin()).isFalse();
    }

    @Test
    void 이미_역할이_있는_계정은_시스템_관리자가_될_수_없다() {
        User user = passwordUser();
        user.changeRole(Role.ADMIN);

        assertThatThrownBy(user::designateSystemAdmin).isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 비활성화하면_UserDeactivated를_기록한다() {
        User user = passwordUser();

        user.deactivate(NOW);

        assertThat(user.pendingEvents()).containsExactly(new UserDeactivated(user.getId(), NOW));
    }

    @Test
    void 이미_비활성이면_이벤트를_다시_내지_않는다() {
        User user = passwordUser();
        user.deactivate(NOW);

        user.deactivate(NOW.plusSeconds(60));

        assertThat(user.pendingEvents()).hasSize(1);
    }

    @Test
    void 비활성화에_실패하면_이벤트가_없다() {
        User user = passwordUser();
        user.designateSystemAdmin();

        assertThatThrownBy(() -> user.deactivate(NOW)).isInstanceOf(DomainException.Invalid.class);

        assertThat(user.pendingEvents()).isEmpty();
    }
}
