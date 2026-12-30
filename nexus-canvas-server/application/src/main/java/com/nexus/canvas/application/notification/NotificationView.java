package com.nexus.canvas.application.notification;

import com.nexus.canvas.domain.notification.Notification;
import com.nexus.canvas.domain.notification.NotificationId;
import com.nexus.canvas.domain.notification.NotificationTarget;
import com.nexus.canvas.domain.notification.NotificationType;
import java.time.Instant;

/// 알림함에 보이는 알림 한 건 (애그리거트를 밖으로 내보내지 않으려고 값만 담는다).
public record NotificationView(NotificationId id, NotificationType type, String text, Instant at, boolean read,
                               NotificationTarget target) {

    public static NotificationView of(Notification notification) {
        return new NotificationView(notification.getId(), notification.getType(), notification.getText(),
                notification.getAt(), notification.isRead(), notification.getTarget());
    }
}
