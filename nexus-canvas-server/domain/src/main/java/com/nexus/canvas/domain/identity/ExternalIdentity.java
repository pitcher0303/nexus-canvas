package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// OAuth2/OIDC 공급자의 사용자 (issuer, subject)와 연결한 시각. [UserCredential] 안의 엔티티다.
/// 같은 (issuer, subject)는 한 사용자에게만 연결된다 (유일 제약).
/// 같은 계정인지는 [#sameAccount]로 본다.
@Entity
@Table(name = "user_identities",
        uniqueConstraints = @UniqueConstraint(columnNames = {"issuer", "subject"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ExternalIdentity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String issuer;

    @Column(nullable = false)
    private String subject;

    @Column(name = "linked_at", nullable = false)
    private Instant linkedAt;

    ExternalIdentity(String issuer, String subject, Instant linkedAt) {
        this.issuer = Guard.text(issuer, "공급자(issuer)가 필요합니다");
        this.subject = Guard.text(subject, "공급자 사용자(subject)가 필요합니다");
        this.linkedAt = Guard.required(linkedAt, "연결 시각이 필요합니다");
    }

    public boolean sameAccount(String issuer, String subject) {
        return this.issuer.equals(issuer) && this.subject.equals(subject);
    }
}
