package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/// 노드 활동 ID.
@Embeddable
public record NodeActivityId(String value) implements Serializable {

    public NodeActivityId {
        value = Guard.text(value, "노드 활동 ID가 필요합니다");
    }

    public static NodeActivityId generate() {
        return new NodeActivityId(UuidV7Creator.generate().toString());
    }
}
