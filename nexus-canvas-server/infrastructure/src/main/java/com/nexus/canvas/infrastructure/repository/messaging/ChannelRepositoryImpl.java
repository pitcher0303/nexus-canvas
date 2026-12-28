package com.nexus.canvas.infrastructure.repository.messaging;

import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.ChannelRepository;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class ChannelRepositoryImpl implements ChannelRepository {
    private final ChannelJpaRepository channelJpaRepository;

    @Override
    public Channel save(Channel channel) {
        return channelJpaRepository.save(channel);
    }

    @Override
    public Optional<Channel> findById(ChannelId id) {
        return channelJpaRepository.findById(id);
    }

    @Override
    public Optional<Channel> findByMemberKey(String memberKey) {
        return channelJpaRepository.findByMemberKey(memberKey);
    }

    @Override
    public Optional<Channel> findThreadByNode(NodeId nodeId) {
        return channelJpaRepository.findThreadByNode(nodeId.value());
    }

    @Override
    public List<Channel> findAllBySpace(SpaceId spaceId) {
        return channelJpaRepository.findAllBySpace(spaceId.value());
    }

    @Override
    public List<Channel> findFollowingSpace(SpaceId spaceId) {
        return channelJpaRepository.findFollowingSpace(spaceId.value());
    }
}
