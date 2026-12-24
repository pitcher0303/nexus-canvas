package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/**
 * 스페이스 내부 ID. 표시 키(SpaceKey)와 무관하다.
 */
@Embeddable
public record SpaceId(String value) implements Serializable {

    public SpaceId {
        value = Guard.text(value, "스페이스 ID가 필요합니다");
    }

    public static SpaceId generate() {
        return new SpaceId(UuidV7Creator.generate().toString());
    }
}
