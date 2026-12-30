package com.nexus.canvas.application.work;

import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeGraphChange;
import java.util.List;

/// 노드를 쓴 결과. 프론트는 `updated`를 캐시에 그대로 합치므로, 이번 요청으로 바뀐 노드를 전부 담는다
/// (새로 만든 노드, 다시 열린 상위, 순서가 바뀐 형제, 같이 옮겨진 하위).
///
/// - created: 새로 만든 노드
/// - updated: 바뀐 노드 전부 (created 포함)
/// - reopened: 완료에서 다시 열린 노드. 요청한 노드 자신은 뺀다 ("상위 노드 NX-130이 다시 열렸어요")
public record NodeChanges(List<NodeView> created, List<NodeView> updated, List<NodeView> reopened) {

    static NodeChanges of(SpaceKey spaceKey, NodeGraphChange change, NodeId self) {
        return new NodeChanges(
                views(spaceKey, change.created()),
                views(spaceKey, change.updated()),
                views(spaceKey, change.reopened().stream().filter(node -> !node.getId().equals(self)).toList()));
    }

    static List<NodeView> views(SpaceKey spaceKey, List<Node> nodes) {
        return nodes.stream().map(node -> NodeView.of(spaceKey, node)).toList();
    }
}
