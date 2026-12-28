package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/// 대화방 멤버 저장소 (구현은 infrastructure).
/// 안 읽은 수를 바꾸는 두 메서드는 원자 갱신이라 호출하는 쪽에 트랜잭션이 있어야 한다.
public interface ChannelMemberRepository {

    ChannelMember save(ChannelMember member);

    List<ChannelMember> saveAll(Iterable<ChannelMember> members);

    Optional<ChannelMember> findByChannelAndUser(ChannelId channelId, UserId userId);

    /// 방의 멤버 전부 (멤버 목록, 알림 대상, readBy 계산)
    List<ChannelMember> findAllByChannel(ChannelId channelId);

    /// 한 사람이 속한 방의 멤버 행 전부 (대화 목록)
    List<ChannelMember> findAllByUser(UserId userId);

    /// 한 사람이 한 스페이스의 방들에서 맡은 멤버 행 (스페이스에서 빠질 때 모든 방에서 뺀다)
    List<ChannelMember> findAllByUserInSpace(UserId userId, SpaceId spaceId);

    /// 지운다. 지울 때 [ChannelMember#leave]가 기록한 이벤트가 발행된다.
    void delete(ChannelMember member);

    /// 메시지를 쓰면 보낸 사람을 뺀 멤버의 안 읽은 수를 1 올린다. 올린 행 수를 돌려준다.
    int incrementUnreadExcept(ChannelId channelId, UserId sender);

    /// 읽음 처리: 안 읽은 수를 0으로, 읽음 위치를 at으로.
    void markRead(ChannelId channelId, UserId userId, Instant at);
}
