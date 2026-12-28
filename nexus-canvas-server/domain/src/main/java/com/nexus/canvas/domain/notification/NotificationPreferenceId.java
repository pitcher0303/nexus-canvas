package com.nexus.canvas.domain.notification;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.UuidV7Creator;
import jakarta.persistence.Embeddable;

import java.io.Serializable;

/// 알림 설정 ID.
@Embeddable
public record NotificationPreferenceId(String value) implements Serializable {

    public NotificationPreferenceId {
        value = Guard.text(value, "알림 설정 ID가 필요합니다");
    }

    public static NotificationPreferenceId generate() {
        return new NotificationPreferenceId(UuidV7Creator.generate().toString());
    }
}
