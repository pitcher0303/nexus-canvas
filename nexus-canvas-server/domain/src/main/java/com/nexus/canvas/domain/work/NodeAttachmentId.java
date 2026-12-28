package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/// 노드 첨부 ID.
@Embeddable
public record NodeAttachmentId(String value) implements Serializable {

    public NodeAttachmentId {
        value = Guard.text(value, "노드 첨부 ID가 필요합니다");
    }

    public static NodeAttachmentId generate() {
        return new NodeAttachmentId(UuidV7Creator.generate().toString());
    }
}
