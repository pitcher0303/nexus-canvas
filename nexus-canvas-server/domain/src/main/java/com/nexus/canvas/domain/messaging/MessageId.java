package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;
import java.io.Serializable;

/**
 * 메시지 ID. messaging 컨텍스트가 채워질 때까지 다른 컨텍스트가 참조할 수 있도록 먼저 둔다.
 */
@Embeddable
public record MessageId(String value) implements Serializable {

    public MessageId {
        value = Guard.text(value, "메시지 ID가 필요합니다");
    }

    public static MessageId generate() {
        return new MessageId(UuidV7Creator.generate().toString());
    }
}
