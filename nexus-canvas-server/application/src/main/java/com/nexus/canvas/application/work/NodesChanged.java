package com.nexus.canvas.application.work;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeId;
import java.util.Collection;
import java.util.List;

/// 한 스페이스에서 노드가 바뀌었다는 응용 이벤트 (생성·수정·이동·삭제·스테이지 정리·스프린트 삭제 등).
/// 서비스가 저장한 뒤 한 번 발행하고, 커밋되면 [NodeRealtimeListener]가 스페이스 멤버에게 `node.changed`로 알린다.
/// 노드 내용은 담지 않는다 (커밋된 최신 값을 리스너가 읽는다). 삭제된 노드도 `deleted`로 알려야 하므로 ID만 둔다.
///
/// `actor`는 바꾼 사람이다 (스페이스 키가 바뀐 경우처럼 사람이 아니면 null).
public record NodesChanged(SpaceId spaceId, UserId actor, List<NodeId> nodeIds) {

    public NodesChanged {
        nodeIds = List.copyOf(nodeIds);
    }

    /// 바뀐 노드들로 만든다.
    public static NodesChanged of(SpaceId spaceId, UserId actor, Collection<Node> nodes) {
        return new NodesChanged(spaceId, actor, nodes.stream().map(Node::getId).toList());
    }
}
