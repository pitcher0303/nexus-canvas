package com.nexus.canvas.application.space;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelMember;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import com.nexus.canvas.domain.messaging.ChannelRepository;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceId;
import java.time.Instant;
import java.util.Collection;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/// 스페이스 멤버가 바뀔 때 스페이스의 방(채널·스레드) 멤버를 맞춘다.
///
/// - 스페이스를 만들면 `#KEY-general` 방(스페이스 멤버 전체를 따라간다)을 같이 만든다.
/// - 새 멤버는 스페이스를 따라가는 방(`followsSpace`)에 들어간다. 따로 고른 채널에는 넣지 않는다.
/// - 스페이스에서 빠진 사람은 그 스페이스의 모든 방에서 나간다.
/// - 맞추는 입·퇴장은 "들어왔습니다" 같은 시스템 메시지를 남기지 않는다 (`announce = false`).
@Component
@RequiredArgsConstructor
class SpaceChannels {
    private final ChannelRepository channelRepository;
    private final ChannelMemberRepository channelMemberRepository;

    void createGeneral(Space space, Collection<UserId> members, UserId actor, Instant at) {
        String name = space.getKey().value().toLowerCase() + "-general";
        Channel general = channelRepository.save(Channel.spaceChannel(space.getId(), name, true));
        channelMemberRepository.saveAll(members.stream()
                .map(user -> ChannelMember.join(general.getId(), user, actor, at, false))
                .toList());
    }

    void join(SpaceId spaceId, Collection<UserId> added, UserId actor, Instant at) {
        if (added.isEmpty()) {
            return;
        }
        for (Channel channel : channelRepository.findFollowingSpace(spaceId)) {
            channelMemberRepository.saveAll(added.stream()
                    .map(user -> ChannelMember.join(channel.getId(), user, actor, at, false))
                    .toList());
        }
    }

    void leave(SpaceId spaceId, Collection<UserId> removed, UserId actor, Instant at) {
        for (UserId user : removed) {
            for (ChannelMember member : channelMemberRepository.findAllByUserInSpace(user, spaceId)) {
                member.leave(actor, at, false);
                channelMemberRepository.delete(member);
            }
        }
    }
}
