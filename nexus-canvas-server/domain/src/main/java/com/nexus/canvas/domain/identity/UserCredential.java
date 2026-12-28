package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 사용자의 로그인 수단 (애그리거트 루트). 비밀번호 해시와 외부 계정(OAuth2/OIDC), 마지막 로그인 시각을 가진다.
/// 사용자(User)마다 하나이고 같은 ID를 쓴다. 로그인 때마다 바뀌므로 User 밖에 둔다 (1.1).
///
/// - 불변식: 로그인 수단(비밀번호 또는 외부 계정)이 하나 이상. 마지막 수단은 해제할 수 없다.
/// - 해시(bcrypt)는 애플리케이션 층이 만든다. 이 객체는 해시 문자열만 저장한다.
/// - 비활성 사용자의 로그인을 막는 것은 [User#canLogin]이다. 로그인 서비스가 둘 다 확인한다.
@Entity
@Table(name = "user_credentials")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserCredential {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "user_id"))
    private UserId userId;

    /// bcrypt 해시. null = 외부 계정으로만 로그인. 로그인 서비스가 PasswordEncoder로 맞춰 본다
    private String passwordHash;

    @Getter(AccessLevel.NONE)
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "user_id", nullable = false)
    private final List<ExternalIdentity> identities = new ArrayList<>();

    private Instant lastLoginAt;

    @Version
    private long version;

    public List<ExternalIdentity> getIdentities() {
        return identities.isEmpty() ? Collections.emptyList() : Collections.unmodifiableList(identities);
    }

    /// 비밀번호로 가입한 사용자의 로그인 수단.
    public static UserCredential withPassword(UserId userId, String passwordHash) {
        UserCredential credential = new UserCredential();
        credential.userId = Guard.required(userId, "사용자가 필요합니다");
        credential.passwordHash = Guard.text(passwordHash, "비밀번호 해시가 필요합니다");
        return credential;
    }

    /// 외부 계정으로 가입한 사용자의 로그인 수단 (선택 화면의 "새 계정 만들기"). 비밀번호는 없다.
    public static UserCredential withIdentity(UserId userId, String issuer, String subject, Instant now) {
        UserCredential credential = new UserCredential();
        credential.userId = Guard.required(userId, "사용자가 필요합니다");
        credential.identities.add(new ExternalIdentity(issuer, subject, now));
        return credential;
    }

    public boolean hasPassword() {
        return passwordHash != null;
    }

    /// 비밀번호를 정하거나 바꾼다.
    public void setPassword(String passwordHash) {
        this.passwordHash = Guard.text(passwordHash, "비밀번호 해시가 필요합니다");
    }

    /// 비밀번호 로그인을 끈다. 다른 로그인 수단이 없으면 거부한다.
    public void removePassword() {
        Guard.check(!identities.isEmpty(), "마지막 로그인 수단은 해제할 수 없습니다");
        this.passwordHash = null;
    }

    /// 외부 계정을 연결한다. 이미 연결된 (issuer, subject)면 아무것도 하지 않는다.
    public void linkIdentity(String issuer, String subject, Instant now) {
        if (hasIdentity(issuer, subject)) {
            return;
        }
        identities.add(new ExternalIdentity(issuer, subject, now));
    }

    /// 외부 계정 연결을 푼다. 마지막 로그인 수단이면 거부한다.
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

    public void recordLogin(Instant now) {
        this.lastLoginAt = Guard.required(now, "로그인 시각이 필요합니다");
    }
}
