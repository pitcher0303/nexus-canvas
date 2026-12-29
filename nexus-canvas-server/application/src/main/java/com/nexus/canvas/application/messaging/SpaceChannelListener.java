package com.nexus.canvas.application.messaging;

import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelMember;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import com.nexus.canvas.domain.messaging.ChannelRepository;
import com.nexus.canvas.domain.space.SpaceEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/// 스페이스 방 리스너. [SpaceEvent]를 받아 스페이스의 방(채널·스레드) 멤버를 스페이스에 맞춘다.
/// 스페이스의 변경과 같이 커밋되도록 BEFORE_COMMIT으로 받는다.
///
/// - `Created`: `{key}-general` 방(스페이스 멤버 전체를 따라간다)을 만들고 만든 사람을 넣는다.
///   처음에 같이 넣은 다른 멤버는 이어서 오는 `MemberAdded`로 들어간다 (이벤트 순서대로 처리한다).
/// - `MemberAdded`: 스페이스를 따라가는 방(`followsSpace`)에 넣는다. 따로 고른 채널에는 넣지 않는다.
/// - `MemberRemoved`: 그 스페이스의 모든 방에서 뺀다.
/// - 입·퇴장은 "들어왔습니다" 시스템 메시지를 남기지 않는다 (`announce = false`). 스페이스를 따라가는 것이기 때문이다.
/// - `KeyChanged`는 쓰지 않는다 (방 이름 `{key}-general`은 만들 때 정해지고 따라 바뀌지 않는다).
@Component
@RequiredArgsConstructor
class SpaceChannelListener {

    private final ChannelRepository channels;
    private final ChannelMemberRepository channelMembers;

    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    void on(SpaceEvent event) {
        switch (event) {
            case SpaceEvent.Created created -> createGeneral(created);
            case SpaceEvent.MemberAdded added -> join(added);
            case SpaceEvent.MemberRemoved removed -> leave(removed);
            case SpaceEvent.KeyChanged ignored -> {
            }
        }
    }

    private void createGeneral(SpaceEvent.Created event) {
        String name = event.key().value().toLowerCase() + "-general";
        Channel general = channels.save(Channel.spaceChannel(event.spaceId(), name, true));
        channelMembers.save(ChannelMember.join(general.getId(), event.creator(), event.creator(),
                event.occurredAt(), false));
    }

    private void join(SpaceEvent.MemberAdded event) {
        for (Channel channel : channels.findFollowingSpace(event.spaceId())) {
            if (channelMembers.findByChannelAndUser(channel.getId(), event.userId()).isEmpty()) {
                channelMembers.save(ChannelMember.join(channel.getId(), event.userId(), event.userId(),
                        event.occurredAt(), false));
            }
        }
    }

    private void leave(SpaceEvent.MemberRemoved event) {
        for (ChannelMember member : channelMembers.findAllByUserInSpace(event.userId(), event.spaceId())) {
            member.leave(event.userId(), event.occurredAt(), false);
            channelMembers.delete(member);
        }
    }
}
