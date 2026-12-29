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
import com.nexus.canvas.was.security.AuthenticatedUser;
import com.nexus.canvas.was.web.messaging.MessagingDtos.ChannelResponse;
import com.nexus.canvas.was.web.messaging.MessagingDtos.ClosedRequest;
import com.nexus.canvas.was.web.messaging.MessagingDtos.MembersRequest;
import com.nexus.canvas.was.web.messaging.MessagingDtos.OpenChannelRequest;
import com.nexus.canvas.was.web.messaging.MessagingDtos.OpenedResponse;
import com.nexus.canvas.was.web.messaging.MessagingDtos.UpdateChannelRequest;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/// 대화방 API. 응답은 모두 "나" 기준(unread·muted·hidden)이다. 실시간 반영은 STOMP `channel.updated`.
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ChannelController {
    private final ChannelService channels;
    private final ThreadService threads;

    @GetMapping("/channels")
    List<ChannelResponse> myChannels(@AuthenticationPrincipal AuthenticatedUser me) {
        return channels.myChannels(me.userId()).stream().map(ChannelResponse::from).toList();
    }

    /// 새로 만들면 201, 이미 있는 방(나와의 대화·DM)이면 200 (내 숨김을 푼다)
    @PostMapping("/channels")
    ResponseEntity<OpenedResponse> open(@AuthenticationPrincipal AuthenticatedUser me,
                                        @RequestBody OpenChannelRequest request) {
        ChannelService.Opened opened = channels.open(me.userId(), new OpenChannel(type(request.type()),
                request.name(), userIds(request.memberIds()),
                request.spaceId() == null ? null : new SpaceId(request.spaceId())));
        return ResponseEntity.status(opened.created() ? HttpStatus.CREATED : HttpStatus.OK)
                .body(new OpenedResponse(ChannelResponse.from(opened.channel()), opened.created()));
    }

    @PatchMapping("/channels/{id}")
    ChannelResponse update(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                           @RequestBody UpdateChannelRequest request) {
        return ChannelResponse.from(channels.update(me.userId(), new ChannelId(id),
                new UpdateChannel(request.name(), request.muted(), request.hidden())));
    }

    /// 나를 뺀 목록이면 방에서 나가고 204를 돌려준다.
    @PutMapping("/channels/{id}/members")
    ResponseEntity<ChannelResponse> setMembers(@AuthenticationPrincipal AuthenticatedUser me,
                                               @PathVariable String id, @RequestBody MembersRequest request) {
        return channels.setMembers(me.userId(), new ChannelId(id), userIds(request.memberIds()))
                .map(view -> ResponseEntity.ok(ChannelResponse.from(view)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/channels/{id}/read")
    ChannelResponse markRead(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id) {
        return ChannelResponse.from(channels.markRead(me.userId(), new ChannelId(id)));
    }

    /// 스레드만. 수동으로 종료하거나 다시 연다 (시스템 메시지가 남는다).
    @PostMapping("/channels/{id}/closed")
    ChannelResponse setClosed(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                              @RequestBody ClosedRequest request) {
        return ChannelResponse.from(threads.setClosed(me.userId(), new ChannelId(id),
                Boolean.TRUE.equals(request.closed())));
    }

    /// 노드의 스레드를 찾고 없으면 만든다 (스레드는 이 요청으로만 생긴다). 새로 만들면 201.
    @PostMapping("/threads/{nodeId}")
    ResponseEntity<OpenedResponse> openThread(@AuthenticationPrincipal AuthenticatedUser me,
                                              @PathVariable String nodeId) {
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
