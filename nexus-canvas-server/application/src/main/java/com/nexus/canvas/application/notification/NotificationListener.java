package com.nexus.canvas.application.notification;

import com.nexus.canvas.application.realtime.RealtimeEvent;
import com.nexus.canvas.application.realtime.RealtimePublisher;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelMember;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import com.nexus.canvas.domain.messaging.ChannelRepository;
import com.nexus.canvas.domain.messaging.MessageEvent;
import com.nexus.canvas.domain.notification.Delivery;
import com.nexus.canvas.domain.notification.Notification;
import com.nexus.canvas.domain.notification.NotificationPreference;
import com.nexus.canvas.domain.notification.NotificationPreferenceRepository;
import com.nexus.canvas.domain.notification.NotificationRepository;
import com.nexus.canvas.domain.notification.NotificationTarget;
import com.nexus.canvas.domain.notification.NotificationType;
import com.nexus.canvas.domain.work.NodeEvent;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/// 알림 리스너. 일어난 일([MessageEvent], [NodeEvent])을 받아 받는 사람의 알림 설정으로 알림함에 넣고 실시간으로 알린다
/// (`domain-model.md` 4.7).
///
/// - MENTION: 글에서 멘션된 그 방 멤버. THREAD: 그 스레드에 쓴 적 있는 멤버 (멘션 받은 사람·알림을 끈 사람은 뺀다)
/// - ASSIGN: 새 담당자. NODE: 노드 담당자에게 상태 변경 (설정의 "노드 상태 변경"을 끄면 알림함에도 넣지 않는다)
/// - 일을 한 사람 자신에게는 보내지 않는다.
/// - 커밋된 뒤 새 트랜잭션에서 만든다. 알림이 실패해도 원래 일은 되돌리지 않고 로그만 남긴다.
/// - 마감 임박(DUE)과 메일은 예약 작업 모듈이 생기면 붙인다 (지금은 만들지 않는다).
@Slf4j
@Component
@RequiredArgsConstructor
class NotificationListener {
    private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");
    private static final String SOMEONE = "누군가";

    private final NotificationRepository notifications;
    private final NotificationPreferenceRepository preferences;
    private final ChannelRepository channels;
    private final ChannelMemberRepository channelMembers;
    private final NodeRepository nodes;
    private final UserRepository users;
    private final RealtimePublisher publisher;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    void on(MessageEvent event) {
        if (!(event instanceof MessageEvent.Posted posted)) {
            return;
        }
        try {
            onPosted(posted);
        } catch (RuntimeException e) {
            log.warn("메시지 알림을 만들지 못했습니다: {}", event, e);
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    void on(NodeEvent event) {
        try {
            switch (event) {
                case NodeEvent.Assigned assigned -> onAssigned(assigned);
                case NodeEvent.StageChanged changed -> onStageChanged(changed);
                default -> {
                }
            }
        } catch (RuntimeException e) {
            log.warn("노드 알림을 만들지 못했습니다: {}", event, e);
        }
    }

    private void onPosted(MessageEvent.Posted posted) {
        Channel channel = channels.findById(posted.channelId()).orElse(null);
        if (channel == null) {
            return;
        }
        List<ChannelMember> members = channelMembers.findAllByChannel(channel.getId());
        Set<UserId> memberIds = members.stream().map(ChannelMember::getUserId).collect(Collectors.toSet());
        Set<UserId> mentioned = posted.mentions().stream()
                .filter(user -> !user.equals(posted.author()) && memberIds.contains(user))
                .collect(Collectors.toSet());
        NotificationTarget target = channel.isThread()
                ? NotificationTarget.thread(channel.getNodeId()) : NotificationTarget.room(channel.getId());
        String author = userName(posted.author());
        String place = place(channel);
        for (UserId user : mentioned) {
            deliver(user, NotificationType.MENTION, author + "님이 " + place + "에서 회원님을 멘션했어요", target);
        }
        if (!channel.isThread()) {
            return;
        }
        for (ChannelMember member : members) {
            UserId user = member.getUserId();
            if (member.isParticipated() && !member.isMuted() && !user.equals(posted.author()) && !mentioned.contains(user)) {
                deliver(user, NotificationType.THREAD, author + "님이 " + place + "에 새 글을 남겼어요", target);
            }
        }
    }

    private void onAssigned(NodeEvent.Assigned event) {
        if (event.to() == null || event.to().equals(event.actor())) {
            return;
        }
        deliver(event.to(), NotificationType.ASSIGN,
                userName(event.actor()) + "님이 '" + nodeTitle(event.nodeId()) + "' 노드를 회원님에게 지정했어요",
                NotificationTarget.node(event.nodeId()));
    }

    private void onStageChanged(NodeEvent.StageChanged event) {
        nodes.findById(event.nodeId()).map(node -> node.getAssigneeId())
                .filter(assignee -> assignee != null && !assignee.equals(event.actor()))
                .ifPresent(assignee -> deliver(assignee, NotificationType.NODE,
                        userName(event.actor()) + "님이 '" + nodeTitle(event.nodeId()) + "' 노드의 상태를 바꿨어요",
                        NotificationTarget.node(event.nodeId())));
    }

    /// 받는 사람의 설정으로 알림함에 넣을지 정하고, 넣으면 저장한 뒤 실시간으로 알린다 (소리·팝업 신호 포함).
    private void deliver(UserId recipient, NotificationType type, String text, NotificationTarget target) {
        NotificationPreference preference = preferences.findByUser(recipient)
                .orElseGet(() -> NotificationPreference.defaultsFor(recipient));
        Delivery delivery = preference.deliveryFor(type, LocalTime.now(ZONE));
        if (!delivery.inbox()) {
            return;
        }
        Notification saved = notifications.save(Notification.of(recipient, type, text, target, Instant.now(), null));
        publisher.sendToUser(recipient, new RealtimeEvent.NotificationCreated(NotificationView.of(saved), delivery.signal()));
    }

    private String place(Channel channel) {
        return switch (channel.getType()) {
            case THREAD -> "'" + nodeTitle(channel.getNodeId()) + "' 스레드";
            case CHANNEL -> "#" + channel.getName();
            case GROUP -> channel.getName();
            case DM -> "1:1 대화";
            case SELF -> "나와의 대화";
        };
    }

    private String nodeTitle(NodeId nodeId) {
        return nodes.findById(nodeId).map(node -> node.getTitle()).orElse("삭제된 노드");
    }

    private String userName(UserId userId) {
        List<User> found = userId == null ? List.of() : users.findAllByIds(List.of(userId));
        return found.isEmpty() ? SOMEONE : found.getFirst().getName();
    }
}

