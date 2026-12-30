package com.nexus.canvas.was.websocket;

import com.nexus.canvas.application.presence.PresenceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

/// STOMP 연결이 끊기면 그 연결이 남긴 접속 표시를 지우고 알린다.
@Slf4j
@Component
@RequiredArgsConstructor
class PresenceDisconnectListener {
    private final PresenceService presence;

    @EventListener
    void on(SessionDisconnectEvent event) {
        try {
            presence.disconnect(event.getSessionId());
        } catch (RuntimeException e) {
            log.warn("끊긴 연결의 접속 표시를 정리하지 못했습니다: {}", event.getSessionId(), e);
        }
    }
}
