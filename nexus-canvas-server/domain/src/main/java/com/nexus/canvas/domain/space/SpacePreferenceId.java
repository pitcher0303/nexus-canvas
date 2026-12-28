package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/**
 * 스페이스 개인 설정 ID.
 */
@Embeddable
public record SpacePreferenceId(String value) implements Serializable {

    public SpacePreferenceId {
        value = Guard.text(value, "스페이스 설정 ID가 필요합니다");
    }

    public static SpacePreferenceId generate() {
        return new SpacePreferenceId(UuidV7Creator.generate().toString());
    }
}
