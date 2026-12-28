package com.nexus.canvas.infrastructure.repository.work;

import com.nexus.canvas.domain.work.NodeActivity;
import com.nexus.canvas.domain.work.NodeActivityRepository;
import com.nexus.canvas.domain.work.NodeId;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

@AllArgsConstructor
@Repository
public class NodeActivityRepositoryImpl implements NodeActivityRepository {
    private final NodeActivityJpaRepository nodeActivityJpaRepository;

    @Override
    public NodeActivity save(NodeActivity activity) {
        return nodeActivityJpaRepository.save(activity);
    }

    @Override
    public List<NodeActivity> findAllByNode(NodeId nodeId) {
        return nodeActivityJpaRepository.findAllByNodeId_ValueOrderByAtDesc(nodeId.value());
    }
}
