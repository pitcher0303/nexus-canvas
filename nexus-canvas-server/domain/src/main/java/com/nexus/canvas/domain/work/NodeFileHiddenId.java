package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/// 노드에서 숨긴 대화 파일 ID.
@Embeddable
public record NodeFileHiddenId(String value) implements Serializable {

    public NodeFileHiddenId {
        value = Guard.text(value, "숨긴 파일 ID가 필요합니다");
    }

    public static NodeFileHiddenId generate() {
        return new NodeFileHiddenId(UuidV7Creator.generate().toString());
    }
}
