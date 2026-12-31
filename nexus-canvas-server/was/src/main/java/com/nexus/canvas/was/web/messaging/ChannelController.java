package com.nexus.canvas.was.web.messaging;

import com.nexus.canvas.application.messaging.ChannelService;
import com.nexus.canvas.application.messaging.ChannelService.OpenChannel;
import com.nexus.canvas.application.messaging.ChannelService.UpdateChannel;
import com.nexus.canvas.application.messaging.ThreadService;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.ChannelType;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import com.nexus.canvas.was.web.messaging.MessagingDtos.ChannelResponse;
import com.nexus.canvas.was.web.messaging.MessagingDtos.ClosedRequest;
import com.nexus.canvas.was.web.messaging.MessagingDtos.MembersRequest;
import com.nexus.canvas.was.web.messaging.MessagingDtos.OpenChannelRequest;
import com.nexus.canvas.was.web.messaging.MessagingDtos.OpenedResponse;
import com.nexus.canvas.was.web.messaging.MessagingDtos.UpdateChannelRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/// 대화방 API. 응답은 모두 "나" 기준(unread·muted·hidden)이다. 실시간 반영은 STOMP `channel.updated`.
@Tag(name = "Channel", description = "대화방·노드 스레드 관리. 응답은 모두 현재 사용자 기준이다.")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ChannelController {
    private final ChannelService channels;
    private final ThreadService threads;

    @Operation(summary = "내 대화방 목록 조회")
    @GetMapping("/channels")
    List<ChannelResponse> myChannels(@NexusUserPrincipal NexusUser me) {
        return channels.myChannels(me.userId()).stream().map(ChannelResponse::from).toList();
    }

    /// 새로 만들면 201, 이미 있는 방(나와의 대화·DM)이면 200 (내 숨김을 푼다)
    @Operation(summary = "대화방 열기·생성", description = "새로 만들면 201, 이미 있는 방(SELF·DM)이면 숨김을 풀고 200(created=false)으로 돌려준다.")
    @PostMapping("/channels")
    ResponseEntity<OpenedResponse> open(@NexusUserPrincipal NexusUser me,
                                        @RequestBody OpenChannelRequest request) {
        ChannelService.Opened opened = channels.open(me.userId(), new OpenChannel(type(request.type()),
                request.name(), userIds(request.memberIds()),
                request.spaceId() == null ? null : new SpaceId(request.spaceId())));
        return ResponseEntity.status(opened.created() ? HttpStatus.CREATED : HttpStatus.OK)
                .body(new OpenedResponse(ChannelResponse.from(opened.channel()), opened.created()));
    }

    @Operation(summary = "대화방 설정 수정", description = "보낸 필드만 변경한다. name은 GROUP·CHANNEL만, muted·hidden은 내 설정만 바뀐다.")
    @PatchMapping("/channels/{id}")
    ChannelResponse update(@NexusUserPrincipal NexusUser me,
                           @Parameter(description = "대화방 ID") @PathVariable String id,
                           @RequestBody UpdateChannelRequest request) {
        return ChannelResponse.from(channels.update(me.userId(), new ChannelId(id),
                new UpdateChannel(request.name(), request.muted(), request.hidden())));
    }

    /// 나를 뺀 목록이면 방에서 나가고 204를 돌려준다.
    @Operation(summary = "대화방 멤버 교체", description = "본인이 빠진 목록을 보내면 방에서 나가고 204를 돌려준다.")
    @PutMapping("/channels/{id}/members")
    ResponseEntity<ChannelResponse> setMembers(@NexusUserPrincipal NexusUser me,
                                               @Parameter(description = "대화방 ID") @PathVariable String id,
                                               @RequestBody MembersRequest request) {
        return channels.setMembers(me.userId(), new ChannelId(id), userIds(request.memberIds()))
                .map(view -> ResponseEntity.ok(ChannelResponse.from(view)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @Operation(summary = "대화방 읽음 처리")
    @PostMapping("/channels/{id}/read")
    ChannelResponse markRead(@NexusUserPrincipal NexusUser me,
                             @Parameter(description = "대화방 ID") @PathVariable String id) {
        return ChannelResponse.from(channels.markRead(me.userId(), new ChannelId(id)));
    }

    /// 스레드만. 수동으로 종료하거나 다시 연다 (시스템 메시지가 남는다).
    @Operation(summary = "스레드 종료·재오픈", description = "노드 스레드 전용. 수동으로 종료하거나 다시 열고 시스템 메시지를 남긴다.")
    @PostMapping("/channels/{id}/closed")
    ChannelResponse setClosed(@NexusUserPrincipal NexusUser me,
                              @Parameter(description = "스레드(대화방) ID") @PathVariable String id,
                              @RequestBody ClosedRequest request) {
        return ChannelResponse.from(threads.setClosed(me.userId(), new ChannelId(id),
                Boolean.TRUE.equals(request.closed())));
    }

    /// 노드의 스레드를 찾고 없으면 만든다 (스레드는 이 요청으로만 생긴다). 새로 만들면 201.
    @Operation(summary = "노드 스레드 열기", description = "노드의 스레드를 조회하고 없으면 새로 만든다(신규 201, 기존 200).")
    @PostMapping("/threads/{nodeId}")
    ResponseEntity<OpenedResponse> openThread(@NexusUserPrincipal NexusUser me,
                                              @Parameter(description = "노드 ID") @PathVariable String nodeId) {
        ThreadService.Opened opened = threads.open(me.userId(), new NodeId(nodeId));
        return ResponseEntity.status(opened.created() ? HttpStatus.CREATED : HttpStatus.OK)
                .body(new OpenedResponse(ChannelResponse.from(opened.channel()), opened.created()));
    }

    private static ChannelType type(String value) {
        try {
            return ChannelType.valueOf(value == null ? "" : value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new DomainException.Invalid("대화방 종류는 SELF, DM, GROUP, CHANNEL 중 하나입니다");
        }
    }

    private static List<UserId> userIds(List<String> values) {
        return values == null ? List.of() : values.stream().map(UserId::new).toList();
    }
}
