package com.nexus.canvas.application.notification;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.notification.Notification;
import com.nexus.canvas.domain.notification.NotificationId;
import com.nexus.canvas.domain.notification.NotificationRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 내 알림함: 목록 읽기와 읽음 처리. 알림을 만드는 것은 [NotificationListener]다 (직접 만드는 API가 없다).
@Service
@Transactional
@RequiredArgsConstructor
public class NotificationService {
    /// 알림함에 한 번에 보내는 최대 개수 (최신순)
    static final int LIMIT = 100;

    private final NotificationRepository notifications;

    @Transactional(readOnly = true)
    public List<NotificationView> mine(UserId me) {
        return notifications.findRecentByRecipient(me, LIMIT).stream().map(NotificationView::of).toList();
    }

    /// 한 건을 읽음으로. 남의 알림이면 403, 없으면 404. 알림함 전체를 돌려준다.
    public List<NotificationView> read(UserId me, NotificationId id) {
        Notification notification = notifications.findById(id)
                .orElseThrow(() -> new DomainException.NotFound("알림을 찾을 수 없습니다"));
        notification.requireRecipient(me);
        notification.markRead();
        notifications.save(notification);
        return mine(me);
    }

    /// 전부 읽음으로. 알림함 전체를 돌려준다.
    public List<NotificationView> readAll(UserId me) {
        notifications.markAllRead(me);
        return mine(me);
    }
}
