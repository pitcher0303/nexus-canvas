package com.nexus.canvas.domain.file;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/// 파일 ID. 저장 위치(키)와 무관하다.
@Embeddable
public record FileId(String value) implements Serializable {

    public FileId {
        value = Guard.text(value, "파일 ID가 필요합니다");
    }

    public static FileId generate() {
        return new FileId(UuidV7Creator.generate().toString());
    }
}
