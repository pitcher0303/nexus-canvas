package com.nexus.canvas.domain.notification;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/// 알림 ID.
@Embeddable
public record NotificationId(String value) implements Serializable {

    public NotificationId {
        value = Guard.text(value, "알림 ID가 필요합니다");
    }

    public static NotificationId generate() {
        return new NotificationId(UuidV7Creator.generate().toString());
    }
}
