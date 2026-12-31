package com.nexus.canvas.application.notification;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.notification.NotificationPreference;
import com.nexus.canvas.domain.notification.NotificationPreferenceRepository;
import com.nexus.canvas.domain.notification.NotificationSettings;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 내 알림 설정 조회와 저장 (`GET/PUT /api/me/notification-preferences`).
/// 아직 저장한 적 없는 사용자는 DB에 행을 만들지 않고 기본값([NotificationSettings#defaults])을 돌려준다.
@Service
@Transactional
@RequiredArgsConstructor
public class NotificationPreferenceService {
    private final NotificationPreferenceRepository preferences;

    @Transactional(readOnly = true)
    public NotificationSettings mine(UserId me) {
        return preferences.findByUser(me)
                .map(NotificationPreference::getSettings)
                .orElseGet(NotificationSettings::defaults);
    }

    /// 내 알림 설정을 통째로 바꾼다. 행이 없으면 새로 만들어 저장한다.
    public NotificationSettings replace(UserId me, NotificationSettings settings) {
        NotificationPreference preference = preferences.findByUser(me)
                .orElseGet(() -> NotificationPreference.defaultsFor(me));
        preference.replace(settings);
        return preferences.save(preference).getSettings();
    }
}
