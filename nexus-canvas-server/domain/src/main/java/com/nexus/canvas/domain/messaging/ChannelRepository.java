package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import java.util.List;
import java.util.Optional;

/// 대화방 저장소 (구현은 infrastructure).
public interface ChannelRepository {

    Channel save(Channel channel);

    Optional<Channel> findById(ChannelId id);

    /// SELF·DM을 찾는다 ([Channel#selfKey], [Channel#dmKey]). 이미 있으면 그 방을 돌려주려고 쓴다.
    Optional<Channel> findByMemberKey(String memberKey);

    /// 노드의 스레드
    Optional<Channel> findThreadByNode(NodeId nodeId);

    /// 한 스페이스의 방 전부 (CHANNEL·THREAD)
    List<Channel> findAllBySpace(SpaceId spaceId);

    /// 스페이스 멤버를 따라가는 방 (스레드, `#KEY-general`). 스페이스 멤버가 바뀔 때 맞추는 데 쓴다.
    List<Channel> findFollowingSpace(SpaceId spaceId);
}
