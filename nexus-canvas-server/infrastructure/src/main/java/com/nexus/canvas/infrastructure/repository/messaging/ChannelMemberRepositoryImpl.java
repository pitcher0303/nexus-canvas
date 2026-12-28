package com.nexus.canvas.infrastructure.repository.messaging;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.ChannelMember;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import com.nexus.canvas.domain.space.SpaceId;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class ChannelMemberRepositoryImpl implements ChannelMemberRepository {
    private final ChannelMemberJpaRepository channelMemberJpaRepository;

    @Override
    public ChannelMember save(ChannelMember member) {
        return channelMemberJpaRepository.save(member);
    }

    @Override
    public List<ChannelMember> saveAll(Iterable<ChannelMember> members) {
        return channelMemberJpaRepository.saveAll(members);
    }

    @Override
    public Optional<ChannelMember> findByChannelAndUser(ChannelId channelId, UserId userId) {
        return channelMemberJpaRepository.findByChannelAndUser(channelId.value(), userId.value());
    }

    @Override
    public List<ChannelMember> findAllByChannel(ChannelId channelId) {
        return channelMemberJpaRepository.findAllByChannel(channelId.value());
    }

    @Override
    public List<ChannelMember> findAllByUser(UserId userId) {
        return channelMemberJpaRepository.findAllByUser(userId.value());
    }

    @Override
    public List<ChannelMember> findAllByUserInSpace(UserId userId, SpaceId spaceId) {
        return channelMemberJpaRepository.findAllByUserInSpace(userId.value(), spaceId.value());
    }

    @Override
    public void delete(ChannelMember member) {
        channelMemberJpaRepository.delete(member);
    }

    @Override
    public int incrementUnreadExcept(ChannelId channelId, UserId sender) {
        return channelMemberJpaRepository.incrementUnreadExcept(channelId.value(), sender.value());
    }

    @Override
    public void markRead(ChannelId channelId, UserId userId, Instant at) {
        channelMemberJpaRepository.markRead(channelId.value(), userId.value(), at);
    }
}
