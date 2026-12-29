package com.nexus.canvas.application.messaging;

import com.nexus.canvas.application.messaging.query.ChatQueryRepository;
import com.nexus.canvas.application.messaging.query.MessageView;
import com.nexus.canvas.application.realtime.RealtimeEvent;
import com.nexus.canvas.application.realtime.RealtimePublisher;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelMember;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import com.nexus.canvas.domain.messaging.MessageEvent;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/// 메시지 실시간 알림 리스너. [MessageEvent]를 받아 **커밋된 뒤** 그 방의 멤버에게 알린다
/// (`message.created`·`message.deleted`·`message.linked`).
///
/// - 보낸 사람에게도 보낸다 (다른 탭을 위해). 프론트가 메시지 ID로 걸러서 두 번 붙지 않게 한다.
/// - `message.created`의 `unread`는 받는 사람의 값이다.
/// - 알림이 실패해도 이미 커밋된 일은 되돌리지 않는다. 로그만 남기고, 놓친 것은 REST로 다시 읽는다.
@Slf4j
@Component
@RequiredArgsConstructor
class MessageRealtimeListener {
    private final ChannelMemberRepository channelMembers;
    private final ChatQueryRepository chatQuery;
    private final RealtimePublisher publisher;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    void on(MessageEvent event) {
        try {
            List<ChannelMember> members = channelMembers.findAllByChannel(event.channelId());
            List<UserId> users = members.stream().map(ChannelMember::getUserId).toList();
            switch (event) {
                case MessageEvent.Posted posted -> chatQuery.findMessage(posted.messageId())
                        .ifPresent(message -> sendCreated(members, message));
                case MessageEvent.Deleted deleted -> publisher.sendToUsers(users,
                        new RealtimeEvent.MessageDeleted(deleted.messageId(), deleted.channelId()));
                case MessageEvent.LinksReplaced linked -> publisher.sendToUsers(users,
                        new RealtimeEvent.MessageLinked(linked.messageId(), linked.channelId(),
                                List.copyOf(linked.nodeIds())));
            }
        } catch (RuntimeException e) {
            log.warn("메시지 실시간 알림을 보내지 못했습니다: {}", event, e);
        }
    }

    /// 시스템 메시지(들어옴·나감 등)도 일반 메시지처럼 `message.created`로 알린다.
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    void on(SystemMessageAdded event) {
        try {
            List<ChannelMember> members = channelMembers.findAllByChannel(event.channelId());
            chatQuery.findMessage(event.messageId()).ifPresent(message -> sendCreated(members, message));
        } catch (RuntimeException e) {
            log.warn("시스템 메시지 실시간 알림을 보내지 못했습니다: {}", event, e);
        }
    }

    private void sendCreated(List<ChannelMember> members, MessageView message) {
        for (ChannelMember member : members) {
            publisher.sendToUser(member.getUserId(), new RealtimeEvent.MessageCreated(message, member.getUnreadCount()));
        }
    }
}
