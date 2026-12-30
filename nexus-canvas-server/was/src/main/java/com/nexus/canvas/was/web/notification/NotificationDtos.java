package com.nexus.canvas.was.web.notification;

import com.nexus.canvas.application.notification.NotificationView;
import java.time.Instant;
import java.util.List;

/// 알림 API의 응답 모양. 종류·대상 종류는 enum 이름(대문자) 그대로다.
public final class NotificationDtos {

    private NotificationDtos() {
    }

    /// 알림을 누르면 가는 곳. `kind`: ROOM(id = 방) · THREAD(id = 스레드가 달린 노드) · NODE(id = 노드)
    public record TargetResponse(String kind, String id) {
    }

    /// `type`: MENTION · THREAD · NODE · ASSIGN · DUE
    public record NotificationResponse(String id, String type, String text, Instant at, boolean read,
                                       TargetResponse target) {

        public static NotificationResponse from(NotificationView view) {
            return new NotificationResponse(view.id().value(), view.type().name(), view.text(), view.at(),
                    view.read(), new TargetResponse(view.target().kind().name(), view.target().id()));
        }

        static List<NotificationResponse> from(List<NotificationView> views) {
            return views.stream().map(NotificationResponse::from).toList();
        }
    }
}
