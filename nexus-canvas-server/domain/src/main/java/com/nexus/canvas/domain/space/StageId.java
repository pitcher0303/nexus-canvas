package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;
import java.io.Serializable;

/**
 * 스테이지(노드 보드 컬럼) ID. 스페이스 안에서 유일하다.
 */
@Embeddable
public record StageId(String value) implements Serializable {

    public StageId {
        value = Guard.text(value, "스테이지 ID가 필요합니다");
    }

    public static StageId generate() {
        return new StageId(UuidV7Creator.generate().toString());
    }
}
