package com.nexus.canvas.domain.focus;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/// 포커스 ID.
@Embeddable
public record FocusId(String value) implements Serializable {

    public FocusId {
        value = Guard.text(value, "포커스 ID가 필요합니다");
    }

    public static FocusId generate() {
        return new FocusId(UuidV7Creator.generate().toString());
    }
}
