package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;
import java.io.Serializable;

/**
 * 비밀번호 재설정 토큰 ID.
 */
@Embeddable
public record PasswordResetTokenId(String value) implements Serializable {

    public PasswordResetTokenId {
        value = Guard.text(value, "재설정 토큰 ID가 필요합니다");
    }

    public static PasswordResetTokenId generate() {
        return new PasswordResetTokenId(UuidV7Creator.generate().toString());
    }
}
