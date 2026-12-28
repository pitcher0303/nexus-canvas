package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/// 대화방 멤버(방과 사용자 한 쌍) ID.
@Embeddable
public record ChannelMemberId(String value) implements Serializable {

    public ChannelMemberId {
        value = Guard.text(value, "대화방 멤버 ID가 필요합니다");
    }

    public static ChannelMemberId generate() {
        return new ChannelMemberId(UuidV7Creator.generate().toString());
    }
}
