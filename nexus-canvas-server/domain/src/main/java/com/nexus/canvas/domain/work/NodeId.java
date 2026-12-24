package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;
import java.io.Serializable;

/**
 * 노드 내부 ID. 바뀌지 않는다. 표시 키(NX-104)와 무관하다 (NodeKey).
 * 다른 애그리거트는 이 ID로만 노드를 가리킨다.
 */
@Embeddable
public record NodeId(String value) implements Serializable {

    public NodeId {
        value = Guard.text(value, "노드 ID가 필요합니다");
    }

    public static NodeId generate() {
        return new NodeId(UuidV7Creator.generate().toString());
    }
}
