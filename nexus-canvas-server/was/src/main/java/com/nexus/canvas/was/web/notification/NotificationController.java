package com.nexus.canvas.was.web.notification;

import com.nexus.canvas.application.notification.NotificationService;
import com.nexus.canvas.domain.notification.NotificationId;
import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import com.nexus.canvas.was.web.notification.NotificationDtos.NotificationResponse;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/// 내 알림함. 알림은 직접 만들지 않고 다른 일(멘션·스레드 글·담당 지정 등)이 일어날 때 서버가 만든다.
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationService notifications;

    /// 최신순 최대 100건
    @GetMapping
    List<NotificationResponse> list(@NexusUserPrincipal NexusUser me) {
        return NotificationResponse.from(notifications.mine(me.userId()));
    }

    /// `id`가 `all`이면 전부 읽음. 응답은 어느 쪽이든 알림함 전체다.
    @PostMapping("/{id}/read")
    List<NotificationResponse> read(@NexusUserPrincipal NexusUser me, @PathVariable String id) {
        return NotificationResponse.from("all".equals(id)
                ? notifications.readAll(me.userId())
                : notifications.read(me.userId(), new NotificationId(id)));
    }
}
