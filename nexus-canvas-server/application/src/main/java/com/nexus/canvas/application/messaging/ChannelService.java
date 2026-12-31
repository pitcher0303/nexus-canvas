package com.nexus.canvas.application.messaging;

import com.nexus.canvas.application.identity.ActiveUsers;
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
import com.nexus.canvas.domain.messaging.ChannelType;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceMember;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 대화방 유스케이스: 내 방 목록, 방 만들기(나와의 대화·DM·그룹·스페이스 채널), 이름·알림 끔·숨김, 멤버 바꾸기, 읽음.
/// 방 멤버는 그 방의 멤버만 볼 수 있고 고칠 수 있다. 스레드는 [ThreadService]가 맡는다.
/// 응답은 모두 "나" 기준(unread·muted·hidden)이다.
@Service
@Transactional
@RequiredArgsConstructor
public class ChannelService {
    private final ChannelRepository channelRepository;
    private final ChannelMemberRepository channelMemberRepository;
    private final ChatQueryRepository chatQueryRepository;
    private final ChatAccess access;
    private final SpaceAccess spaceAccess;
    private final ActiveUsers activeUsers;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    /// `SELF`는 다른 값이 필요 없고, `DM`은 `memberIds`에 상대 한 명, `GROUP`은 `name`과 멤버,
    /// `CHANNEL`은 `spaceId`·`name`과 그 스페이스 멤버 중 고른 사람. 나는 항상 멤버로 들어간다.
    public record OpenChannel(ChannelType type, String name, Collection<UserId> memberIds, SpaceId spaceId) {
    }

    /// `created`가 false면 이미 있던 방을 돌려준 것이다 (나와의 대화, DM).
    public record Opened(ChannelView channel, boolean created) {
    }

    /// 값이 null인 필드는 바꾸지 않는다. `name`은 GROUP·CHANNEL만 (빈 값이면 바꾸지 않는다).
    /// `muted`·`hidden`은 나만의 값이다.
    public record UpdateChannel(String name, Boolean muted, Boolean hidden) {
    }

    /// 내 방 목록. 나와의 대화는 사용자마다 처음부터 있어야 하므로, 아직 없으면 여기서 만든다
    /// (가입·외부 계정·시드 데이터 등 사용자가 생기는 길이 여러 곳이라 목록을 볼 때 한 번에 챙긴다).
    public List<ChannelView> myChannels(UserId me) {
        if (channelRepository.findByMemberKey(Channel.selfKey(me)).isEmpty()) {
            createView(me, Channel.self(me), List.of(), clock.instant());
        }
        return chatQueryRepository.findChannels(me);
    }

    public Opened open(UserId me, OpenChannel command) {
        Guard.required(command.type(), "대화방 종류가 필요합니다");
        Instant now = clock.instant();
        Set<UserId> others = new LinkedHashSet<>(command.memberIds() == null ? List.of() : command.memberIds());
        others.remove(me);
        return switch (command.type()) {
            case SELF -> openShared(me, Channel.selfKey(me), () -> Channel.self(me), List.of(), now);
            case DM -> {
                Guard.check(others.size() == 1, "DM은 상대 한 명이 필요합니다");
                UserId other = others.iterator().next();
                activeUsers.require(List.of(other));
                yield openShared(me, Channel.dmKey(me, other), () -> Channel.dm(me, other), List.of(other), now);
            }
            case GROUP -> {
                Guard.check(!others.isEmpty(), "그룹 대화는 나 말고 한 명 이상이 필요합니다");
                activeUsers.require(others);
                yield create(me, Channel.group(command.name()), others, now);
            }
            case CHANNEL -> {
                Space space = spaceAccess.requireMember(command.spaceId(), me);
                Guard.check(!space.isArchived(), "보관된 스페이스에는 채널을 만들 수 없습니다");
                requireSpaceMembers(space, others);
                yield create(me, Channel.spaceChannel(space.getId(), command.name(), false), others, now);
            }
            case THREAD -> throw new DomainException.Invalid("스레드는 노드에서 시작합니다");
        };
    }

    public ChannelView update(UserId me, ChannelId id, UpdateChannel command) {
        Joined joined = access.requireMember(id, me);
        if (command.name() != null) {
            joined.channel().rename(command.name());
            channelRepository.save(joined.channel());
            eventPublisher.publishEvent(new ChannelChanged(id));
        }
        if (command.muted() != null) {
            joined.me().mute(command.muted());
        }
        if (command.hidden() != null) {
            joined.me().hide(command.hidden());
        }
        channelMemberRepository.save(joined.me());
        return view(id, me);
    }

    /// 멤버를 주어진 목록으로 바꾼다. 들어온 사람과 나간 사람은 시스템 메시지로 남는다.
    /// SELF·DM과 스페이스를 따라가는 방은 바꿀 수 없다(400). 나를 빼면 방에서 나가고 빈 값을 돌려준다.
    public Optional<ChannelView> setMembers(UserId me, ChannelId id, Collection<UserId> memberIds) {
        Joined joined = access.requireMember(id, me);
        Channel channel = joined.channel();
        channel.requireMembersChangeable();
        access.requireWritable(channel);
        Set<UserId> target = new LinkedHashSet<>(memberIds == null ? List.of() : memberIds);
        Guard.check(!target.isEmpty(), "멤버는 한 명 이상이어야 합니다");

        List<ChannelMember> current = channelMemberRepository.findAllByChannel(id);
        Set<UserId> currentIds = current.stream().map(ChannelMember::getUserId)
                .collect(Collectors.toCollection(LinkedHashSet::new));
        List<UserId> added = target.stream().filter(user -> !currentIds.contains(user)).toList();
        activeUsers.require(added);
        if (channel.getSpaceId() != null) {
            requireSpaceMembers(spaceAccess.load(channel.getSpaceId()), added);
        }

        Instant now = clock.instant();
        channelMemberRepository.saveAll(added.stream()
                .map(user -> ChannelMember.join(id, user, me, now, true)).toList());
        for (ChannelMember member : current) {
            if (!target.contains(member.getUserId())) {
                member.leave(me, now, true);
                channelMemberRepository.delete(member);
            }
        }
        // 들어옴·나감은 ChannelEvent로 이미 알려지므로 ChannelChanged를 따로 발행하지 않는다 (중복 알림 방지).
        return target.contains(me) ? Optional.of(view(id, me)) : Optional.empty();
    }

    /// 읽음 처리: 내 안 읽은 수를 0으로, 읽음 위치를 지금으로.
    public ChannelView markRead(UserId me, ChannelId id) {
        Joined joined = access.requireMember(id, me);
        channelMemberRepository.markRead(id, me, clock.instant());
        // 이 방(스레드면 그 노드)을 가리키는 안 읽은 알림도 읽음으로 (알림함·벨의 안 읽음 표시)
        eventPublisher.publishEvent(new ChannelRead(me, id, joined.channel().getNodeId()));
        return view(id, me);
    }

    /// 같은 방이 하나만 있는 종류(나와의 대화, DM). 이미 있으면 그 방을 돌려주고 내 숨김을 푼다.
    private Opened openShared(UserId me, String memberKey, java.util.function.Supplier<Channel> factory,
                              Collection<UserId> others, Instant now) {
        Optional<Channel> existing = channelRepository.findByMemberKey(memberKey);
        if (existing.isEmpty()) {
            return new Opened(createView(me, factory.get(), others, now), true);
        }
        ChannelId id = existing.get().getId();
        channelMemberRepository.findByChannelAndUser(id, me).ifPresentOrElse(member -> {
            member.hide(false);
            channelMemberRepository.save(member);
        }, () -> channelMemberRepository.save(ChannelMember.join(id, me, me, now, false)));
        return new Opened(view(id, me), false);
    }

    private Opened create(UserId me, Channel channel, Collection<UserId> others, Instant now) {
        return new Opened(createView(me, channel, others, now), true);
    }

    /// 방을 저장하고 나와 다른 멤버를 넣는다 (알림 없이: 방을 만든 것이 곧 초대이므로 "들어왔습니다"는 남기지 않는다).
    private ChannelView createView(UserId me, Channel channel, Collection<UserId> others, Instant now) {
        Channel saved = channelRepository.save(channel);
        Set<UserId> all = new LinkedHashSet<>();
        all.add(me);
        all.addAll(others);
        channelMemberRepository.saveAll(all.stream()
                .map(user -> ChannelMember.join(saved.getId(), user, me, now, false)).toList());
        eventPublisher.publishEvent(new ChannelChanged(saved.getId()));
        return view(saved.getId(), me);
    }

    private void requireSpaceMembers(Space space, Collection<UserId> users) {
        Set<UserId> members = space.getMembers().stream().map(SpaceMember::getUserId).collect(Collectors.toSet());
        Guard.check(members.containsAll(users), "스페이스 멤버만 채널에 넣을 수 있습니다");
    }

    private ChannelView view(ChannelId id, UserId me) {
        return chatQueryRepository.findChannel(id, me)
                .orElseThrow(() -> new DomainException.NotFound("대화방을 찾을 수 없습니다"));
    }
}
