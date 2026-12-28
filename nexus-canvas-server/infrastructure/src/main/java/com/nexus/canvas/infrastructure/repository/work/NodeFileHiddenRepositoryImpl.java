package com.nexus.canvas.infrastructure.repository.work;

import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.work.NodeFileHidden;
import com.nexus.canvas.domain.work.NodeFileHiddenRepository;
import com.nexus.canvas.domain.work.NodeId;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;

@AllArgsConstructor
@Repository
public class NodeFileHiddenRepositoryImpl implements NodeFileHiddenRepository {
    private final NodeFileHiddenJpaRepository nodeFileHiddenJpaRepository;

    @Override
    public NodeFileHidden save(NodeFileHidden hidden) {
        return nodeFileHiddenJpaRepository.save(hidden);
    }

    @Override
    public boolean exists(NodeId nodeId, MessageId messageId, FileId fileId) {
        return nodeFileHiddenJpaRepository.existsByNodeMessageFile(nodeId.value(), messageId.value(), fileId.value());
    }

    @Override
    public List<NodeFileHidden> findAllByNode(NodeId nodeId) {
        return nodeFileHiddenJpaRepository.findAllByNode(nodeId.value());
    }
}
