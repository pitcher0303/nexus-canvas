package com.nexus.canvas.was.websocket;

import com.nexus.canvas.application.presence.PresenceMode;
import com.nexus.canvas.application.presence.PresenceService;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import java.security.Principal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Controller;

/// 노드 접속 표시 수신. 클라이언트가 `/app/spaces/{spaceId}/presence`로 보낸다 (쓰기가 아니라 휘발성 신호라 STOMP로 받는다).
///
/// 본문 `{ nodeId, mode, action }`: `action`은 `START`(시작·하트비트, 10초마다 다시 보낸다) 또는 `STOP`.
/// `mode`는 `MOVE`(끌어서 옮기는 중)·`EDIT`(편집창을 연 중). 누구인지는 CONNECT에서 정한 사용자다.
/// 잘못된 신호는 연결을 끊지 않고 무시한다 (표시용이라 오류를 돌려주지 않는다).
@Slf4j
@Controller
@RequiredArgsConstructor
public class PresenceMessageController {
    private final PresenceService presence;

    public record PresenceMessage(String nodeId, String mode, String action) {
    }

    @MessageMapping("/spaces/{spaceId}/presence")
    public void receive(@DestinationVariable String spaceId, PresenceMessage message, Principal principal,
                        SimpMessageHeaderAccessor headers) {
        UserId user = new UserId(principal.getName());
        NodeId node = new NodeId(message.nodeId());
        if ("STOP".equalsIgnoreCase(message.action())) {
            presence.stop(user, new SpaceId(spaceId), node);
            return;
        }
        PresenceMode mode = parseMode(message.mode());
        presence.start(user, headers.getSessionId(), new SpaceId(spaceId), node, mode);
    }

    @MessageExceptionHandler
    void ignore(Exception e) {
        log.debug("접속 표시 신호를 무시했습니다: {}", e.getMessage());
    }

    private static PresenceMode parseMode(String value) {
        try {
            return PresenceMode.valueOf(value == null ? "" : value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new DomainException.Invalid("모드는 MOVE, EDIT 중 하나입니다");
        }
    }
}
