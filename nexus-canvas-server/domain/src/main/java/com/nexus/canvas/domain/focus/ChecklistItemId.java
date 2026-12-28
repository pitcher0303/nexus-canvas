package com.nexus.canvas.domain.focus;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/// 체크리스트 항목 ID. 화면이 항목을 구분하는 데 쓰므로 목록을 다시 보내도 유지한다.
@Embeddable
public record ChecklistItemId(String value) implements Serializable {

    public ChecklistItemId {
        value = Guard.text(value, "체크리스트 항목 ID가 필요합니다");
    }

    public static ChecklistItemId generate() {
        return new ChecklistItemId(UuidV7Creator.generate().toString());
    }
}
