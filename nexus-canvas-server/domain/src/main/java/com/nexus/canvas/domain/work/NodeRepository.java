package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.space.SpaceId;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

/// 노드 저장소 (구현은 infrastructure).
/// 같은 스페이스의 트리를 쓰기 전에 lockSequence로 그 스페이스의 NodeSequence 행을 잠근다.
public interface NodeRepository {

    Node save(Node node);

    List<Node> saveAll(Collection<Node> nodes);

    Optional<Node> findById(NodeId id);

    /// 노드가 속한 스페이스만 읽는다 (노드 엔티티를 영속성 컨텍스트에 올리지 않는다).
    /// 스페이스를 **잠근 뒤에** 노드를 읽어야 기다린 동안 다른 요청이 바꾼 최신 값을 보므로, 잠글 스페이스를 알아내는 데 쓴다.
    Optional<SpaceId> findSpaceId(NodeId id);

    /// 주어진 노드들 (삭제된 노드 포함). 없는 ID는 건너뛴다.
    List<Node> findAllByIds(Collection<NodeId> ids);

    Optional<Node> findByNumber(SpaceId spaceId, int number);

    /// 삭제되지 않은 노드 전부 (캔버스·타임라인·NodeTree 입력)
    List<Node> findAllActiveBySpace(SpaceId spaceId);

    /// 삭제된 노드까지 전부
    List<Node> findAllBySpace(SpaceId spaceId);

    /// 스페이스의 NodeSequence를 잠그고 돌려준다. 없으면 만든다.
    NodeSequence lockSequence(SpaceId spaceId);
}
