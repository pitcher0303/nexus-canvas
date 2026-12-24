package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/**
 * OAuth2/OIDC 공급자의 사용자 (issuer, subject). 비밀번호는 저장하지 않는다.
 */
@Embeddable
public record ExternalIdentity(
        @Column(name = "issuer", nullable = false) String issuer,
        @Column(name = "subject", nullable = false) String subject) {

    public ExternalIdentity {
        issuer = Guard.text(issuer, "공급자(issuer)가 필요합니다");
        subject = Guard.text(subject, "공급자 사용자(subject)가 필요합니다");
    }
}
