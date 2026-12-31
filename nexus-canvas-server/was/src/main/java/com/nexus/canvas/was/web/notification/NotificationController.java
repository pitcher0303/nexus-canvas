package com.nexus.canvas.was.web.notification;

import com.nexus.canvas.application.notification.NotificationPreferenceService;
import com.nexus.canvas.application.notification.NotificationService;
import com.nexus.canvas.domain.notification.NotificationId;
import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import com.nexus.canvas.was.web.notification.NotificationDtos.NotificationPreferenceRequest;
import com.nexus.canvas.was.web.notification.NotificationDtos.NotificationPreferenceResponse;
import com.nexus.canvas.was.web.notification.NotificationDtos.NotificationResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/// 내 알림함과 알림 설정. 알림은 직접 만들지 않고 다른 일(멘션·스레드 글·담당 지정 등)이 일어날 때 서버가 만든다.
@Tag(name = "Notification", description = "내 알림함과 알림 설정.")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationService notifications;
    private final NotificationPreferenceService preferences;

    /// 최신순 최대 100건
    @Operation(summary = "내 알림 목록 조회", description = "내 알림을 최신순으로 최대 100건 돌려준다.")
    @GetMapping("/notifications")
    List<NotificationResponse> list(@NexusUserPrincipal NexusUser me) {
        return NotificationResponse.from(notifications.mine(me.userId()));
    }

    /// `id`가 `all`이면 전부 읽음. 응답은 어느 쪽이든 알림함 전체다.
    @Operation(summary = "알림 읽음 처리", description = "특정 알림 ID 또는 all을 전달해 읽음으로 표시하고, 갱신된 알림 목록 전체를 돌려준다.")
    @PostMapping("/notifications/{id}/read")
    List<NotificationResponse> read(@NexusUserPrincipal NexusUser me,
                                    @Parameter(description = "알림 ID 또는 all") @PathVariable String id) {
        return NotificationResponse.from("all".equals(id)
                ? notifications.readAll(me.userId())
                : notifications.read(me.userId(), new NotificationId(id)));
    }

    @Operation(summary = "내 알림 설정 조회", description = "저장된 설정이 없으면 기본값을 돌려준다.")
    @GetMapping("/me/notification-preferences")
    NotificationPreferenceResponse myPreferences(@NexusUserPrincipal NexusUser me) {
        return NotificationPreferenceResponse.from(preferences.mine(me.userId()));
    }

    @Operation(summary = "내 알림 설정 저장", description = "내 알림 설정을 통째로 저장한다. 방해 금지 시간은 HH:mm(Asia/Seoul) 형식이다.")
    @PutMapping("/me/notification-preferences")
    NotificationPreferenceResponse updatePreferences(@NexusUserPrincipal NexusUser me,
                                                     @RequestBody NotificationPreferenceRequest request) {
        return NotificationPreferenceResponse.from(preferences.replace(me.userId(), request.toSettings()));
    }
}
