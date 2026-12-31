package com.nexus.canvas.application.messaging;

import com.nexus.canvas.application.work.NodeCreatedFromMessage;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import com.nexus.canvas.domain.messaging.ChannelRepository;
import com.nexus.canvas.domain.messaging.Message;
import com.nexus.canvas.domain.messaging.MessageRepository;
import com.nexus.canvas.domain.messaging.SystemMessageType;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/// 메시지로 노드를 만들면 그 메시지가 있는 방에 시스템 메시지를 남긴다:
/// `이서연님이 '오늘 배포 일정…' 메시지로 #[NX-11](노드 ID) 노드를 만들었습니다`.
/// 만든 사람이 그 방 멤버가 아니거나 메시지가 없으면 남기지 않는다 (남의 방에 글을 쓰지 못하게).
@Component
@RequiredArgsConstructor
class NodeOriginMessageListener {
    private static final int QUOTE = 30;

    private final MessageRepository messages;
    private final ChannelRepository channels;
    private final ChannelMemberRepository members;
    private final UserRepository users;
    private final ApplicationEventPublisher eventPublisher;

    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    void on(NodeCreatedFromMessage event) {
        Message origin = messages.findById(event.messageId()).orElse(null);
        if (origin == null || origin.isDeleted()) {
            return;
        }
        Channel channel = channels.findById(origin.getChannelId()).orElse(null);
        if (channel == null || members.findByChannelAndUser(channel.getId(), event.actor()).isEmpty()) {
            return;
        }
        String text = actorName(event) + "님이 '" + quote(origin.getBody()) + "' 메시지로 #["
                + event.nodeKey() + "](" + event.nodeId().value() + ") 노드를 만들었습니다";
        Message saved = messages.save(Message.system(channel, SystemMessageType.NODE_CREATED, event.actor(), text, event.at()));
        eventPublisher.publishEvent(new SystemMessageAdded(saved.getId(), saved.getChannelId()));
    }

    private String actorName(NodeCreatedFromMessage event) {
        List<User> found = users.findAllByIds(List.of(event.actor()));
        return found.isEmpty() ? "알 수 없는 사용자" : found.getFirst().getName();
    }

    /// 원글 앞부분: 멘션·노드 언급(`@[이름](id)`, `#[NX-1](id)`)은 이름·키만 남기고 한 줄로, 30자까지.
    /// 글 없이 파일만 보낸 메시지는 "파일"
    static String quote(String body) {
        String plain = body == null ? "" : body
                .replaceAll("([@#])\\[([^\\]]*)]\\([^)]*\\)", "$1$2")
                .replaceAll("[*_`>~]", "")
                .replaceAll("\\s+", " ")
                .trim();
        if (plain.isEmpty()) {
            return "파일";
        }
        return plain.length() > QUOTE ? plain.substring(0, QUOTE) + "…" : plain;
    }
}
