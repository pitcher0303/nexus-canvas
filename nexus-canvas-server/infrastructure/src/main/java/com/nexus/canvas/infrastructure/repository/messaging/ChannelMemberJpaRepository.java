package com.nexus.canvas.infrastructure.repository.messaging;

import com.nexus.canvas.domain.messaging.ChannelMember;
import com.nexus.canvas.domain.messaging.ChannelMemberId;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface ChannelMemberJpaRepository extends JpaRepository<ChannelMember, ChannelMemberId> {

    @Query("select m from ChannelMember m where m.channelId.value = :channelId and m.userId.value = :userId")
    Optional<ChannelMember> findByChannelAndUser(@Param("channelId") String channelId, @Param("userId") String userId);

    @Query("select m from ChannelMember m where m.channelId.value = :channelId")
    List<ChannelMember> findAllByChannel(@Param("channelId") String channelId);

    @Query("select m from ChannelMember m where m.userId.value = :userId")
    List<ChannelMember> findAllByUser(@Param("userId") String userId);

    @Query("select m from ChannelMember m where m.userId.value = :userId and m.channelId.value in "
            + "(select c.id.value from Channel c where c.spaceId.value = :spaceId)")
    List<ChannelMember> findAllByUserInSpace(@Param("userId") String userId, @Param("spaceId") String spaceId);

    /// 보낸 사람을 뺀 멤버의 안 읽은 수를 1 올린다 (원자 갱신).
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update ChannelMember m set m.unreadCount = m.unreadCount + 1 "
            + "where m.channelId.value = :channelId and m.userId.value <> :sender")
    int incrementUnreadExcept(@Param("channelId") String channelId, @Param("sender") String sender);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update ChannelMember m set m.unreadCount = 0, m.lastReadAt = :at "
            + "where m.channelId.value = :channelId and m.userId.value = :userId")
    int markRead(@Param("channelId") String channelId, @Param("userId") String userId, @Param("at") Instant at);
}
