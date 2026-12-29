package com.nexus.canvas.application.messaging;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.ChannelMember;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import com.nexus.canvas.domain.messaging.ChannelRepository;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/// 대화방에 대한 권한 확인. 방 멤버는 `ChannelMember` 행이 정한다 (스페이스를 따라가는 방은
/// `SpaceChannelListener`가 맞춰 둔다).
///
/// - 방을 읽거나 쓰려면 그 방의 멤버여야 한다 (아니면 403, 방이 없으면 404).
/// - 쓰기는 방이 속한 스페이스가 보관되지 않아야 하고(400), 스레드면 그 노드가 삭제되지 않아야 한다(409).
@Component
@RequiredArgsConstructor
class ChatAccess {
    private final ChannelRepository channelRepository;
    private final ChannelMemberRepository channelMemberRepository;
    private final SpaceRepository spaceRepository;
    private final NodeRepository nodeRepository;

    /// 방과 그 방에서의 나(멤버 행)
    record Joined(Channel channel, ChannelMember me) {
    }

    Joined requireMember(ChannelId channelId, UserId me) {
        Channel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new DomainException.NotFound("대화방을 찾을 수 없습니다"));
        ChannelMember member = channelMemberRepository.findByChannelAndUser(channelId, me)
                .orElseThrow(() -> new DomainException.Forbidden("대화방 멤버가 아닙니다"));
        return new Joined(channel, member);
    }

    /// 이 방에 메시지를 쓰거나 방을 바꿀 수 있는지 (스페이스 보관, 삭제된 노드의 스레드를 막는다)
    void requireWritable(Channel channel) {
        if (channel.getSpaceId() != null) {
            spaceRepository.findById(channel.getSpaceId()).filter(Space::isArchived).ifPresent(space -> {
                throw new DomainException.Invalid("보관된 스페이스의 대화방에는 쓸 수 없습니다");
            });
        }
        if (channel.isThread()) {
            nodeRepository.findById(channel.getNodeId()).filter(Node::isDeleted).ifPresent(node -> {
                throw new DomainException.Conflict("삭제된 노드의 스레드입니다");
            });
        }
    }
}
