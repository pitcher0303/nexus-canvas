package com.nexus.canvas.domain.notification;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 사용자 한 명의 알림 설정 (애그리거트 루트). 알림을 서버가 판단하는 기준이다.
/// 행이 없으면 기본값이다 ([#defaultsFor], 저장하지 않아도 된다).
///
/// - 이벤트가 오면 리스너가 받는 사람의 설정으로 [#deliveryFor]를 불러 알림함에 넣을지,
///   소리·팝업 신호와 메일을 보낼지 정한다.
/// - 브라우저 알림 권한은 브라우저의 것이라 서버에는 설정 값만 둔다.
@Entity
@Table(name = "notification_preferences", uniqueConstraints = @UniqueConstraint(columnNames = "user_id"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NotificationPreference {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private NotificationPreferenceId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "user_id", nullable = false))
    private UserId userId;

    @Embedded
    private NotificationSettings settings;

    public static NotificationPreference defaultsFor(UserId userId) {
        NotificationPreference preference = new NotificationPreference();
        preference.id = NotificationPreferenceId.generate();
        preference.userId = Guard.required(userId, "사용자가 필요합니다");
        preference.settings = NotificationSettings.defaults();
        return preference;
    }

    /// 설정을 통째로 바꾼다 (`PUT /me/notification-preferences`).
    public void replace(NotificationSettings settings) {
        this.settings = Guard.required(settings, "설정이 필요합니다");
    }

    /// 이 알림을 어떻게 전할지. `now`는 서버 시간대(Asia/Seoul)의 현재 시각이다.
    ///
    /// - 노드 상태 변경(NODE)은 `nodeStatus`를 끄면 알림함에도 넣지 않는다. 나머지 종류는 항상 넣는다.
    /// - 소리·팝업은 `browser`가 켜져 있고 방해 금지 시간이 아닐 때만 보낸다.
    /// - 메일은 중요 알림(멘션·할당·마감)이고 `mail`이 켜져 있을 때 보낸다. 방해 금지 시간에도 보낸다
    ///   (소리·팝업이 아니므로). 메일 서버 설정이 없으면 보내는 쪽이 건너뛴다.
    public Delivery deliveryFor(NotificationType type, LocalTime now) {
        if (type == NotificationType.NODE && !settings.nodeStatus()) {
            return Delivery.NONE;
        }
        boolean signal = settings.browser() && !settings.isQuietAt(now);
        boolean mail = settings.mail() && type.isImportant();
        return new Delivery(true, signal, mail);
    }
}
