package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.DomainEvent;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.data.domain.AbstractAggregateRoot;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 사용자 (애그리거트 루트). 우리 서비스의 계정 하나이고, 비밀번호와 외부 계정(OAuth2/OIDC)은
 * 거기에 붙는 로그인 수단이다.
 * <ul>
 *   <li>불변식: 로그인 수단(비밀번호 또는 외부 계정)이 하나 이상. 마지막 수단은 해제할 수 없다.</li>
 *   <li>사용자는 지우지 않고 비활성(deactivatedAt) 처리한다.</li>
 *   <li>online(접속 중)은 저장하지 않고 조회 때 붙인다.</li>
 *   <li>맨 처음 가입한 계정은 SYSTEM_ADMIN. 역할을 바꾸거나 비활성화할 수 없고 하나뿐이다.</li>
 * </ul>
 * 이벤트는 애그리거트가 기록하고(UserDeactivated) 저장할 때 Spring Data가 발행한다.
 * 시각이 필요한 메서드는 Clock 대신 Instant를 받는다 (테스트하기 쉽게).
 */
@Entity
@Table(name = "users", uniqueConstraints = @UniqueConstraint(columnNames = "login_id"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User extends AbstractAggregateRoot<User> {

    private static final Pattern COLOR = Pattern.compile("^#[0-9a-fA-F]{6}$");

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private UserId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "login_id", nullable = false))
    private LoginId loginId;

    /** 연락처이자 비밀번호 재설정 메일을 받는 곳. 검증하지 않고, 유일하지 않다. 소문자로 저장 */
    @Column(nullable = false)
    private String email;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    /** 아바타 색 "#rrggbb". null = 고른 색 없음 (기본색은 웹앱이 userId로 계산) */
    private String color;

    /** 순서 있는 태그. 첫 번째가 대표 태그. 밖으로는 UserTags 값 객체로 내보낸다 (tags()) */
    @Getter(AccessLevel.NONE)
    @ElementCollection
    @CollectionTable(name = "user_tags", joinColumns = @JoinColumn(name = "user_id"))
    @OrderColumn(name = "position")
    @Column(name = "tag", nullable = false, length = UserTags.MAX_LENGTH)
    private List<String> tags = new ArrayList<>();

    /** bcrypt 해시 (해시는 애플리케이션 층이 만든다). null = 외부 계정으로만 로그인 */
    private String passwordHash;

    @ElementCollection
    @CollectionTable(name = "user_identities", joinColumns = @JoinColumn(name = "user_id"))
    private Set<ExternalIdentity> identities = new HashSet<>();

    /** 값이 있으면 비활성(퇴사). 로그인이 막힌다 */
    private Instant deactivatedAt;

    @Column(nullable = false)
    private Instant createdAt;

    private Instant lastLoginAt;

    private User(UserId id, LoginId loginId, String email, String name, Instant createdAt) {
        this.id = id;
        this.loginId = Guard.required(loginId, "로그인 ID가 필요합니다");
        this.email = normalizeEmail(email);
        this.name = Guard.text(name, "이름이 필요합니다");
        this.role = Role.USER;
        this.createdAt = Guard.required(createdAt, "가입 시각이 필요합니다");
    }

    /** 비밀번호로 가입한다. 역할은 USER (맨 처음 계정은 서비스가 designateSystemAdmin으로). */
    public static User registerWithPassword(LoginId loginId, String email, String name,
                                            String passwordHash, Instant now) {
        User user = new User(UserId.generate(), loginId, email, name, now);
        user.passwordHash = Guard.text(passwordHash, "비밀번호 해시가 필요합니다");
        return user;
    }

    /** 외부 계정으로 가입한다 (선택 화면에서 "새 계정 만들기"). 비밀번호는 없다. */
    public static User registerWithIdentity(LoginId loginId, String email, String name,
                                            String issuer, String subject, Instant now) {
        User user = new User(UserId.generate(), loginId, email, name, now);
        user.identities.add(new ExternalIdentity(issuer, subject, now));
        return user;
    }

    // ---- 프로필 ----

    public void rename(String name) {
        this.name = Guard.text(name, "이름이 필요합니다");
    }

    public void changeEmail(String email) {
        this.email = normalizeEmail(email);
    }

    /** 가입 후 로그인 아이디를 바꾼다 (유일 검사는 호출하는 쪽이 저장소로). */
    public void changeLoginId(LoginId loginId) {
        this.loginId = Guard.required(loginId, "로그인 ID가 필요합니다");
    }

    /** null이면 고른 색을 지운다. 값이 있으면 #rrggbb 형식만 검사한다 (팔레트는 웹앱이 안다). */
    public void changeColor(String color) {
        if (color == null || color.isBlank()) {
            this.color = null;
            return;
        }
        String trimmed = color.trim();
        Guard.check(COLOR.matcher(trimmed).matches(), "아바타 색은 #rrggbb 형식입니다");
        this.color = trimmed.toLowerCase();
    }

    public void changeTags(UserTags tags) {
        Guard.required(tags, "태그가 필요합니다");
        this.tags.clear();
        this.tags.addAll(tags.values());
    }

    public UserTags tags() {
        return new UserTags(tags);
    }

    /** ADMIN ↔ USER만 바꾼다. SYSTEM_ADMIN은 바꿀 수도, 만들 수도 없다 (designateSystemAdmin). */
    public void changeRole(Role role) {
        Guard.required(role, "역할이 필요합니다");
        Guard.check(this.role != Role.SYSTEM_ADMIN, "시스템 관리자의 역할은 바꿀 수 없습니다");
        Guard.check(role != Role.SYSTEM_ADMIN, "시스템 관리자는 처음 가입한 계정 하나뿐입니다");
        this.role = role;
    }

    /**
     * 맨 처음 가입한 계정을 시스템 관리자로 정한다. 가입 직후 애플리케이션 서비스가 부른다.
     * "사용자가 한 명도 없을 때만 부른다"는 것은 서비스의 몫이다. 서비스 첫 시작의 동시 가입은
     * 따로 막지 않는다 (둘이 되면 DB에서 직접 고친다).
     */
    public void designateSystemAdmin() {
        Guard.check(role == Role.USER, "새로 가입한 계정만 시스템 관리자가 될 수 있습니다");
        this.role = Role.SYSTEM_ADMIN;
    }

    // ---- 로그인 수단 ----

    public boolean hasPassword() {
        return passwordHash != null;
    }

    /** 비밀번호를 정하거나 바꾼다. */
    public void setPassword(String passwordHash) {
        this.passwordHash = Guard.text(passwordHash, "비밀번호 해시가 필요합니다");
    }

    /** 비밀번호 로그인을 끈다. 다른 로그인 수단이 없으면 거부한다. */
    public void removePassword() {
        Guard.check(!identities.isEmpty(), "마지막 로그인 수단은 해제할 수 없습니다");
        this.passwordHash = null;
    }

    /** 외부 계정을 연결한다. 이미 연결된 (issuer, subject)면 아무것도 하지 않는다. */
    public void linkIdentity(String issuer, String subject, Instant now) {
        if (hasIdentity(issuer, subject)) {
            return;
        }
        identities.add(new ExternalIdentity(issuer, subject, now));
    }

    /** 외부 계정 연결을 푼다. 마지막 로그인 수단이면 거부한다. */
    public void unlinkIdentity(String issuer, String subject) {
        ExternalIdentity target = identities.stream()
                .filter(i -> i.sameAccount(issuer, subject))
                .findFirst()
                .orElseThrow(() -> new DomainException.NotFound("연결된 외부 계정이 아닙니다"));
        Guard.check(passwordHash != null || identities.size() > 1,
                "마지막 로그인 수단은 해제할 수 없습니다");
        identities.remove(target);
    }

    public boolean hasIdentity(String issuer, String subject) {
        return identities.stream().anyMatch(i -> i.sameAccount(issuer, subject));
    }

    // ---- 활성 상태 ----

    public boolean isActive() {
        return deactivatedAt == null;
    }

    /** 비활성(퇴사). 이미 비활성이면 처음 시각을 유지한다. 기존 세션 끊기는 애플리케이션 층의 일. */
    public void deactivate(Instant now) {
        Guard.check(role != Role.SYSTEM_ADMIN, "시스템 관리자는 비활성화할 수 없습니다");
        if (deactivatedAt == null) {
            this.deactivatedAt = Guard.required(now, "비활성 시각이 필요합니다");
            registerEvent(new UserDeactivated(id, now));
        }
    }

    public void reactivate() {
        this.deactivatedAt = null;
    }

    /** 비활성이면 비밀번호·외부 계정 로그인이 모두 막힌다. */
    public boolean canLogin() {
        return isActive();
    }

    public void recordLogin(Instant now) {
        this.lastLoginAt = Guard.required(now, "로그인 시각이 필요합니다");
    }

    // ---- 이벤트 ----

    /** 아직 발행되지 않은 이벤트 (저장하면 Spring Data가 발행하고 비운다). 테스트·확인용 */
    public List<DomainEvent> pendingEvents() {
        return domainEvents().stream().map(DomainEvent.class::cast).toList();
    }

    // ---- 조회용 ----

    /** 대표 태그 (없으면 null) */
    public String mainTag() {
        return tags().main();
    }

    public boolean isAdmin() {
        return role == Role.ADMIN || role == Role.SYSTEM_ADMIN;
    }

    public boolean isSystemAdmin() {
        return role == Role.SYSTEM_ADMIN;
    }

    private static String normalizeEmail(String email) {
        return Guard.text(email, "이메일이 필요합니다").toLowerCase();
    }
}
