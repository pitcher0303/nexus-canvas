package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/// 대화방 ID. 스레드도 다른 방과 같은 아무 문자열이다 (스레드는 노드 ID로 찾는다).
@Embeddable
public record ChannelId(String value) implements Serializable {

    public ChannelId {
        value = Guard.text(value, "대화방 ID가 필요합니다");
    }

    public static ChannelId generate() {
        return new ChannelId(UuidV7Creator.generate().toString());
    }
}
