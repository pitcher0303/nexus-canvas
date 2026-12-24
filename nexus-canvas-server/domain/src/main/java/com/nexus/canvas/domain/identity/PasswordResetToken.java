package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Duration;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 비밀번호 재설정 토큰 (애그리거트 루트). 짧게 살고 자주 생기므로 User 밖에 둔다 (1.1).
 * 1회용이고 유효 시간은 1시간이다. 원문 토큰은 저장하지 않고 해시만 저장한다
 * (해시 계산은 애플리케이션 층이 한다).
 */
@Entity
@Table(name = "password_reset_tokens",
        uniqueConstraints = @UniqueConstraint(columnNames = "token_hash"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PasswordResetToken {

    public static final Duration VALIDITY = Duration.ofHours(1);

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private PasswordResetTokenId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "user_id", nullable = false))
    private UserId userId;

    @Column(name = "token_hash", nullable = false)
    private String tokenHash;

    @Column(nullable = false)
    private Instant expiresAt;

    /** 값이 있으면 이미 쓴 토큰 */
    private Instant usedAt;

    public static PasswordResetToken issue(UserId userId, String tokenHash, Instant now) {
        PasswordResetToken token = new PasswordResetToken();
        token.id = PasswordResetTokenId.generate();
        token.userId = Guard.required(userId, "사용자가 필요합니다");
        token.tokenHash = Guard.text(tokenHash, "토큰 해시가 필요합니다");
        token.expiresAt = Guard.required(now, "발급 시각이 필요합니다").plus(VALIDITY);
        return token;
    }

    public boolean isExpired(Instant now) {
        return !now.isBefore(expiresAt);
    }

    public boolean isUsed() {
        return usedAt != null;
    }

    public boolean isUsable(Instant now) {
        return !isUsed() && !isExpired(now);
    }

    /** 토큰을 쓴다. 이미 썼거나 만료됐으면 400. */
    public void use(Instant now) {
        if (isUsed()) {
            throw new DomainException.Invalid("이미 사용한 재설정 링크입니다");
        }
        if (isExpired(now)) {
            throw new DomainException.Invalid("재설정 링크가 만료되었습니다");
        }
        this.usedAt = now;
    }
}
