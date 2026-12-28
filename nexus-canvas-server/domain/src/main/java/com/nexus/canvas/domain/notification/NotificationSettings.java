package com.nexus.canvas.domain.notification;

import com.nexus.canvas.domain.messaging.ChannelType;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.time.LocalTime;

/// 알림 설정 값 (프론트 `NotificationPrefs`와 같다). 방해 금지 시간은 서버 시간대(Asia/Seoul) 기준이다.
///
/// - browser: 브라우저 알림(소리·팝업)을 받는다
/// - mail: 중요 알림(멘션·할당·마감)을 메일로도 받는다
/// - nodeStatus: 내가 맡거나 참여한 노드의 상태 변경 알림을 받는다
/// - channelAll: 채널의 모든 메시지를 알린다 (끄면 멘션과 스레드 답글만)
/// - direct: 1:1·그룹 대화의 새 메시지를 알린다
/// - quiet: 방해 금지 시간을 쓴다. quietFrom~quietTo 사이에는 소리·팝업 없이 알림함에만 모은다
@Embeddable
public record NotificationSettings(
        @Column(name = "browser", nullable = false) boolean browser,
        @Column(name = "mail", nullable = false) boolean mail,
        @Column(name = "node_status", nullable = false) boolean nodeStatus,
        @Column(name = "channel_all", nullable = false) boolean channelAll,
        @Column(name = "direct", nullable = false) boolean direct,
        @Column(name = "quiet", nullable = false) boolean quiet,
        @Column(name = "quiet_from", nullable = false) LocalTime quietFrom,
        @Column(name = "quiet_to", nullable = false) LocalTime quietTo) {

    public NotificationSettings {
        quietFrom = quietFrom == null ? LocalTime.of(22, 0) : quietFrom;
        quietTo = quietTo == null ? LocalTime.of(8, 0) : quietTo;
    }

    /// 지금 웹앱의 기본값
    public static NotificationSettings defaults() {
        return new NotificationSettings(true, true, true, false, true, false, null, null);
    }

    /// 방해 금지 시간인가. 자정을 넘는 구간(22:00~08:00)도 된다. 시작과 끝이 같으면 아니다.
    public boolean isQuietAt(LocalTime now) {
        if (!quiet || quietFrom.equals(quietTo)) {
            return false;
        }
        if (quietFrom.isBefore(quietTo)) {
            return !now.isBefore(quietFrom) && now.isBefore(quietTo);
        }
        return !now.isBefore(quietFrom) || now.isBefore(quietTo);
    }

    /// 방의 새 메시지(멘션 아님)를 소리·팝업으로 알릴까. 스레드 답글은 항상 알리고, 나와의 대화는 알리지 않는다.
    public boolean wantsChatAlert(ChannelType type) {
        return switch (type) {
            case DM, GROUP -> direct;
            case CHANNEL -> channelAll;
            case THREAD -> true;
            case SELF -> false;
        };
    }
}
