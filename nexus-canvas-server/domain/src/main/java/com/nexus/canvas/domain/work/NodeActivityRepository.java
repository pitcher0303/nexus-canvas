package com.nexus.canvas.domain.work;

import java.util.List;

/// 노드 활동 저장소 (구현은 infrastructure). 추가와 읽기만 한다.
public interface NodeActivityRepository {

    NodeActivity save(NodeActivity activity);

    /// 한 노드의 활동을 최신순으로
    List<NodeActivity> findAllByNode(NodeId nodeId);
}
