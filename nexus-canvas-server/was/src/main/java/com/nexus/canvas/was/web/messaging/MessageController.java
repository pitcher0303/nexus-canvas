package com.nexus.canvas.was.web.messaging;

import com.nexus.canvas.application.messaging.MessageService;
import com.nexus.canvas.application.messaging.MessageService.PostMessage;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.was.security.AuthenticatedUser;
import com.nexus.canvas.was.web.messaging.MessagingDtos.LinksRequest;
import com.nexus.canvas.was.web.messaging.MessagingDtos.MessagePageResponse;
import com.nexus.canvas.was.web.messaging.MessagingDtos.MessageResponse;
import com.nexus.canvas.was.web.messaging.MessagingDtos.PostMessageRequest;
import com.nexus.canvas.was.web.messaging.MessagingDtos.ShareRequest;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/// 메시지 API. 쓰기는 REST로 하고, 다른 사람에게는 STOMP `message.created` 등으로 알려진다.
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class MessageController {
    private final MessageService messages;

    /// 최신부터 `size`개(기본 50, 최대 100). `before`(메시지 ID)가 있으면 그 메시지보다 오래된 것만.
    @GetMapping("/channels/{id}/messages")
    MessagePageResponse messages(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                                 @RequestParam(required = false) String before,
                                 @RequestParam(required = false) Integer size) {
        return MessagePageResponse.from(messages.messages(me.userId(), new ChannelId(id),
                before == null || before.isBlank() ? null : new MessageId(before), size));
    }

    @PostMapping("/channels/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    MessageResponse post(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                         @RequestBody PostMessageRequest request) {
        return MessageResponse.from(messages.post(me.userId(), new ChannelId(id), new PostMessage(
                request.text(),
                request.replyTo() == null ? null : new MessageId(request.replyTo()),
                request.alsoTo() == null ? null : new ChannelId(request.alsoTo()),
                request.fileIds() == null ? List.of() : request.fileIds().stream().map(FileId::new).toList())));
    }

    @DeleteMapping("/messages/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id) {
        messages.delete(me.userId(), new MessageId(id));
    }

    /// 다른 방에 공유한다 (원글은 그대로, `to` 방에 새 메시지 201)
    @PostMapping("/messages/{id}/share")
    @ResponseStatus(HttpStatus.CREATED)
    MessageResponse share(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                          @RequestBody ShareRequest request) {
        return MessageResponse.from(messages.share(me.userId(), new MessageId(id), new ChannelId(request.to())));
    }

    /// 메시지를 기존 노드에 연결한다 (통째로 교체, 빈 배열이면 모두 해제). 연결된 노드 ID를 돌려준다.
    @PutMapping("/messages/{id}/links")
    List<String> replaceLinks(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                              @RequestBody LinksRequest request) {
        List<NodeId> nodeIds = request.nodeIds() == null ? List.of()
                : request.nodeIds().stream().map(NodeId::new).toList();
        return messages.replaceLinks(me.userId(), new MessageId(id), nodeIds).stream().map(NodeId::value).toList();
    }

    @GetMapping("/search/messages")
    List<MessageResponse> search(@AuthenticationPrincipal AuthenticatedUser me, @RequestParam String q,
                                 @RequestParam(required = false) Integer limit) {
        return messages.search(me.userId(), q, limit).stream().map(MessageResponse::from).toList();
    }
}
