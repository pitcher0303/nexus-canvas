package com.nexus.canvas.domain.notification;

import com.nexus.canvas.domain.identity.UserId;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

/// 알림 설정 저장소 (구현은 infrastructure).
/// 설정 행이 없는 사용자는 기본값이다 (`NotificationPreference.defaultsFor`).
public interface NotificationPreferenceRepository {

    NotificationPreference save(NotificationPreference preference);

    Optional<NotificationPreference> findByUser(UserId userId);

    /// 여러 사람의 설정을 한 번에 (스레드 알림처럼 받는 사람이 여럿일 때). 행이 없는 사람은 결과에 없다.
    List<NotificationPreference> findAllByUsers(Collection<UserId> userIds);
}
