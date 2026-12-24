package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/**
 * 사용자 내부 ID. 아무 문자열이면 된다 (표시용 값이 아니다).
 */
@Embeddable
public record UserId(String value) implements Serializable {

    public UserId {
        value = Guard.text(value, "사용자 ID가 필요합니다");
    }

    public static UserId generate() {
        return new UserId(UuidV7Creator.generate().toString());
    }
}
