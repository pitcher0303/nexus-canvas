package com.nexus.canvas.infrastructure.repository.work;

import com.nexus.canvas.domain.work.NodeActivity;
import com.nexus.canvas.domain.work.NodeActivityId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface NodeActivityJpaRepository extends JpaRepository<NodeActivity, NodeActivityId> {

    /// 한 노드의 활동을 최신순으로
    List<NodeActivity> findAllByNodeId_ValueOrderByAtDesc(String nodeId);
}
