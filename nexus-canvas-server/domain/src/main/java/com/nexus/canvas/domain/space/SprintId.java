package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/**
 * 스프린트 ID.
 */
@Embeddable
public record SprintId(String value) implements Serializable {

    public SprintId {
        value = Guard.text(value, "스프린트 ID가 필요합니다");
    }

    public static SprintId generate() {
        return new SprintId(UuidV7Creator.generate().toString());
    }
}
