package com.nexus.canvas.was.web.work;

import com.nexus.canvas.application.presence.PresenceService;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/// 노드 접속 표시 조회. 화면을 처음 열 때 지금 누가 어느 노드를 옮기거나 편집 중인지 한 번 읽는다.
/// 이후 변화는 STOMP `node.presence`로 받는다. 표시를 보내는 쪽은 STOMP `/app/spaces/{id}/presence`다.
@Tag(name = "Presence", description = "스페이스 내 실시간 노드 편집·이동 접속 표시 조회.")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PresenceController {
    private final PresenceService presence;

    @Schema(description = "노드 접속 표시")
    public record PresenceResponse(String nodeId, String userId, String mode) {
    }

    @Operation(summary = "스페이스 노드 접속 표시 조회", description = "현재 스페이스에서 편집·이동 중인 사용자 스냅샷을 돌려준다.")
    @GetMapping("/spaces/{spaceId}/presence")
    List<PresenceResponse> presence(@NexusUserPrincipal NexusUser me,
                                    @Parameter(description = "스페이스 ID") @PathVariable String spaceId) {
        return presence.snapshot(me.userId(), new SpaceId(spaceId)).stream()
                .map(item -> new PresenceResponse(item.nodeId().value(), item.userId().value(), item.mode().name()))
                .toList();
    }
}
