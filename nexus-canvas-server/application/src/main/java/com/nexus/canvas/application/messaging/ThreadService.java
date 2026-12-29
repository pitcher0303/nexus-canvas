package com.nexus.canvas.application.messaging;

import com.nexus.canvas.application.messaging.ChatAccess.Joined;
import com.nexus.canvas.application.messaging.query.ChannelView;
import com.nexus.canvas.application.messaging.query.ChatQueryRepository;
import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.ChannelMember;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import com.nexus.canvas.domain.messaging.ChannelRepository;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceMember;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 노드 스레드 유스케이스. **스레드는 `open`으로만 생긴다** (노드를 언급하거나 화면에서 열기만으로는 만들지 않는다).
/// 스레드 멤버는 스페이스 멤버 전체를 따라가고(`followsSpace`), 열린 채로 시작한다.
/// 닫고 여는 것은 스레드 자신의 상태이고 노드 상태와 무관하다 (방 멤버 누구나, 마지막 쪽이 이긴다).
@Service
@Transactional
@RequiredArgsConstructor
public class ThreadService {
    private final ChannelRepository channelRepository;
    private final ChannelMemberRepository channelMemberRepository;
    private final NodeRepository nodeRepository;
    private final ChatQueryRepository chatQueryRepository;
    private final ChatAccess access;
    private final SpaceAccess spaceAccess;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    /// `created`가 false면 이미 있던 스레드다.
    public record Opened(ChannelView channel, boolean created) {
    }

    /// 노드의 스레드를 찾고, 없으면 만든다. 스페이스 멤버만 (삭제된 노드·보관된 스페이스는 안 된다).
    public Opened open(UserId me, NodeId nodeId) {
        Node node = nodeRepository.findById(nodeId).filter(found -> !found.isDeleted())
                .orElseThrow(() -> new DomainException.NotFound("노드를 찾을 수 없습니다"));
        Space space = spaceAccess.requireMember(node.getSpaceId(), me);
        Optional<Channel> existing = channelRepository.findThreadByNode(nodeId);
        if (existing.isPresent()) {
            ensureMember(existing.get().getId(), me);
            return new Opened(view(existing.get().getId(), me), false);
        }
        Guard.check(!space.isArchived(), "보관된 스페이스에는 스레드를 만들 수 없습니다");

        Channel thread = channelRepository.save(Channel.thread(space.getId(), nodeId));
        Instant now = clock.instant();
        channelMemberRepository.saveAll(space.getMembers().stream()
                .map(SpaceMember::getUserId)
                .map(user -> ChannelMember.join(thread.getId(), user, me, now, false))
                .toList());
        eventPublisher.publishEvent(new ChannelChanged(thread.getId()));
        return new Opened(view(thread.getId(), me), true);
    }

    /// 스레드를 닫거나 다시 연다 (시스템 메시지가 남는다). 스레드가 아니면 400, 이미 그 상태면 아무것도 안 한다.
    public ChannelView setClosed(UserId me, ChannelId channelId, boolean closed) {
        Joined joined = access.requireMember(channelId, me);
        Channel thread = joined.channel();
        Instant now = clock.instant();
        if (closed) {
            thread.close(me, now);
        } else {
            thread.reopen(me, now);
        }
        channelRepository.save(thread);
        return view(channelId, me);
    }

    private void ensureMember(ChannelId channelId, UserId me) {
        if (channelMemberRepository.findByChannelAndUser(channelId, me).isEmpty()) {
            channelMemberRepository.save(ChannelMember.join(channelId, me, me, clock.instant(), false));
        }
    }

    private ChannelView view(ChannelId id, UserId me) {
        return chatQueryRepository.findChannel(id, me)
                .orElseThrow(() -> new DomainException.NotFound("대화방을 찾을 수 없습니다"));
    }
}
