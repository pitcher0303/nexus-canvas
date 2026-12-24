package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.time.Instant;

/**
 * OAuth2/OIDC 공급자의 사용자 (issuer, subject)와 연결한 시각. 같은 (issuer, subject)는
 * 한 사용자에게만 연결된다 (유일 제약). 같은 계정인지는 {@link #sameAccount}로 본다.
 */
@Embeddable
public record ExternalIdentity(
        @Column(name = "issuer", nullable = false) String issuer,
        @Column(name = "subject", nullable = false) String subject,
        @Column(name = "linked_at", nullable = false) Instant linkedAt) {

    public ExternalIdentity {
        issuer = Guard.text(issuer, "공급자(issuer)가 필요합니다");
        subject = Guard.text(subject, "공급자 사용자(subject)가 필요합니다");
        Guard.required(linkedAt, "연결 시각이 필요합니다");
    }

    public boolean sameAccount(String issuer, String subject) {
        return this.issuer.equals(issuer) && this.subject.equals(subject);
    }
}
