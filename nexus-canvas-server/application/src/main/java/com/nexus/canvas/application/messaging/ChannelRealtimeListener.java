package com.nexus.canvas.application.messaging;

import com.nexus.canvas.application.messaging.query.ChatQueryRepository;
import com.nexus.canvas.application.realtime.RealtimeEvent;
import com.nexus.canvas.application.realtime.RealtimePublisher;
import com.nexus.canvas.domain.messaging.ChannelEvent;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.ChannelMember;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/// 대화방 실시간 알림 리스너. 방이 새로 생기거나 이름·멤버·종료 상태가 바뀌면 **커밋된 뒤** 지금 멤버 모두에게
/// `channel.updated`를 보낸다. 받는 사람마다 muted·hidden·unread가 달라서 사람별 View를 읽어 보낸다.
/// 나간 사람은 더 이상 멤버가 아니라 `channel.updated`를 받지 못한다. 대신 나가거나 내보내진 사람에게
/// `channel.removed`를 보내 목록에서 빼게 한다.
/// 실패해도 이미 커밋된 일은 되돌리지 않는다.
@Slf4j
@Component
@RequiredArgsConstructor
class ChannelRealtimeListener {
    private final ChannelMemberRepository channelMembers;
    private final ChatQueryRepository chatQuery;
    private final RealtimePublisher publisher;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    void on(ChannelChanged event) {
        send(event.channelId());
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    void on(ChannelEvent event) {
        send(event.channelId());
        if (event instanceof ChannelEvent.MemberLeft left) {
            sendRemoved(left);
        }
    }

    private void sendRemoved(ChannelEvent.MemberLeft left) {
        try {
            publisher.sendToUser(left.userId(), new RealtimeEvent.ChannelRemoved(left.channelId()));
        } catch (RuntimeException e) {
            log.warn("대화방 제거 알림을 보내지 못했습니다: {}", left, e);
        }
    }

    private void send(ChannelId channelId) {
        try {
            for (ChannelMember member : channelMembers.findAllByChannel(channelId)) {
                chatQuery.findChannel(channelId, member.getUserId())
                        .ifPresent(channel -> publisher.sendToUser(member.getUserId(),
                                new RealtimeEvent.ChannelUpdated(channel)));
            }
        } catch (RuntimeException e) {
            log.warn("대화방 실시간 알림을 보내지 못했습니다: {}", channelId, e);
        }
    }
}
