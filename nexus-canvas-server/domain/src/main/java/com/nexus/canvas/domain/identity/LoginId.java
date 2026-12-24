package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.Embeddable;
import java.io.Serializable;

/**
 * 로그인 아이디. 유일해야 한다 (유일 검사는 저장소가 한다).
 */
@Embeddable
public record LoginId(String value) implements Serializable {

    public LoginId {
        value = Guard.text(value, "로그인 ID가 필요합니다");
    }
}
