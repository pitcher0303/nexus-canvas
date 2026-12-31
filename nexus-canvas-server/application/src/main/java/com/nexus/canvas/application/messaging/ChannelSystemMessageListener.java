package com.nexus.canvas.application.messaging;

import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelEvent;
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

/// 대화방 시스템 메시지 리스너. [ChannelEvent]를 받아 시스템 메시지를 남긴다
/// (들어옴·나감, 스레드 종료·다시 열림). 방의 변경과 같이 커밋되도록 BEFORE_COMMIT으로 받는다.
@Component
@RequiredArgsConstructor
class ChannelSystemMessageListener {

    private static final String UNKNOWN_USER = "알 수 없는 사용자";

    private final ChannelRepository channels;
    private final MessageRepository messages;
    private final UserRepository users;
    private final ApplicationEventPublisher eventPublisher;

    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    void on(ChannelEvent event) {
        Channel channel = channels.findById(event.channelId()).orElse(null);
        if (channel == null) {
            return;
        }
        String text = switch (event) {
            case ChannelEvent.MemberJoined e -> joinedText(e);
            case ChannelEvent.MemberLeft e -> leftText(e);
            case ChannelEvent.Closed e -> "스레드가 종료되었습니다";
            case ChannelEvent.Reopened e -> "스레드가 다시 열렸습니다";
        };
        SystemMessageType type = switch (event) {
            case ChannelEvent.MemberJoined e -> SystemMessageType.MEMBER_JOINED;
            case ChannelEvent.MemberLeft e -> SystemMessageType.MEMBER_LEFT;
            case ChannelEvent.Closed e -> SystemMessageType.THREAD_CLOSED;
            case ChannelEvent.Reopened e -> SystemMessageType.THREAD_REOPENED;
        };
        Message saved = messages.save(Message.system(channel, type, actorOf(event), text, event.occurredAt()));
        eventPublisher.publishEvent(new SystemMessageAdded(saved.getId(), saved.getChannelId()));
    }

    /// 시스템 메시지의 작성자 = 그 일을 한 사람
    private static UserId actorOf(ChannelEvent event) {
        return switch (event) {
            case ChannelEvent.MemberJoined e -> e.actor();
            case ChannelEvent.MemberLeft e -> e.actor();
            case ChannelEvent.Closed e -> e.actor();
            case ChannelEvent.Reopened e -> e.actor();
        };
    }

    private String joinedText(ChannelEvent.MemberJoined event) {
        if (event.userId().equals(event.actor())) {
            return userName(event.userId()) + "님이 들어왔습니다";
        }
        return userName(event.actor()) + "님이 " + userName(event.userId()) + "님을 초대했습니다";
    }

    private String leftText(ChannelEvent.MemberLeft event) {
        if (event.userId().equals(event.actor())) {
            return userName(event.userId()) + "님이 나갔습니다";
        }
        return userName(event.actor()) + "님이 " + userName(event.userId()) + "님을 내보냈습니다";
    }

    private String userName(UserId userId) {
        List<User> found = users.findAllByIds(List.of(userId));
        return found.isEmpty() ? UNKNOWN_USER : found.getFirst().getName();
    }
}
