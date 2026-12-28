package com.nexus.canvas.infrastructure.repository.messaging;

import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelId;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface ChannelJpaRepository extends JpaRepository<Channel, ChannelId> {

    Optional<Channel> findByMemberKey(String memberKey);

    @Query("select c from Channel c where c.nodeId.value = :nodeId")
    Optional<Channel> findThreadByNode(@Param("nodeId") String nodeId);

    @Query("select c from Channel c where c.spaceId.value = :spaceId")
    List<Channel> findAllBySpace(@Param("spaceId") String spaceId);

    @Query("select c from Channel c where c.spaceId.value = :spaceId and c.followsSpace = true")
    List<Channel> findFollowingSpace(@Param("spaceId") String spaceId);
}
