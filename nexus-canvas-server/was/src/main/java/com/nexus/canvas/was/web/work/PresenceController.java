package com.nexus.canvas.was.web.work;

import com.nexus.canvas.application.presence.PresenceService;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.was.security.AuthenticatedUser;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/// 노드 접속 표시 조회. 화면을 처음 열 때 지금 누가 어느 노드를 옮기거나 편집 중인지 한 번 읽는다.
/// 이후 변화는 STOMP `node.presence`로 받는다. 표시를 보내는 쪽은 STOMP `/app/spaces/{id}/presence`다.
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PresenceController {
    private final PresenceService presence;

    public record PresenceResponse(String nodeId, String userId, String mode) {
    }

    @GetMapping("/spaces/{spaceId}/presence")
    List<PresenceResponse> presence(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String spaceId) {
        return presence.snapshot(me.userId(), new SpaceId(spaceId)).stream()
                .map(item -> new PresenceResponse(item.nodeId().value(), item.userId().value(), item.mode().name()))
                .toList();
    }
}
