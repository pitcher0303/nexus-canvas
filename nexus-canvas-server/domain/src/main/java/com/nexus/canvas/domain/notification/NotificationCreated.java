package com.nexus.canvas.domain.notification;

import com.nexus.canvas.domain.common.DomainEvent;
import com.nexus.canvas.domain.identity.UserId;
import java.time.Instant;

/// 알림이 만들어짐. [Notification]이 기록하고 저장할 때 Spring Data가 발행한다 (실시간 `notification.created` 전송용).
public record NotificationCreated(
        NotificationId notificationId,
        UserId recipientId,
        NotificationType type,
        Instant occurredAt) implements DomainEvent {
}
