package com.nexus.canvas.domain.notification;

import com.nexus.canvas.domain.identity.UserId;
import java.util.List;
import java.util.Optional;

/// 알림 저장소 (구현은 infrastructure). 알림함 화면용 목록은 조회 포트로 따로 읽는다.
public interface NotificationRepository {

    Notification save(Notification notification);

    List<Notification> saveAll(List<Notification> notifications);

    Optional<Notification> findById(NotificationId id);

    /// 같은 일로 이미 만들었는가 (`dedupKey`). 마감 임박처럼 되풀이해서 도는 알림에 쓴다.
    boolean existsByRecipientAndDedupKey(UserId recipientId, String dedupKey);

    /// 내 알림을 전부 읽음으로 (`UPDATE … SET is_read = true`). 바뀐 수를 돌려준다.
    int markAllRead(UserId recipientId);

    /// 내 알림 중 이 대상(방·스레드)을 가리키는 안 읽은 알림을 읽음으로. 바뀐 수를 돌려준다.
    int markReadByTarget(UserId recipientId, NotificationTarget target);

    /// 안 읽은 알림 수
    long countUnread(UserId recipientId);

    /// 내 알림함: 최신순으로 limit건 (알림함 화면)
    List<Notification> findRecentByRecipient(UserId recipientId, int limit);
}
