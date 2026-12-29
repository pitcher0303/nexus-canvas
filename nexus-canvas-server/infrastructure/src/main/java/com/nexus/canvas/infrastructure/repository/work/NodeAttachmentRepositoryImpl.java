package com.nexus.canvas.infrastructure.repository.work;

import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.work.NodeAttachment;
import com.nexus.canvas.domain.work.NodeAttachmentId;
import com.nexus.canvas.domain.work.NodeAttachmentRepository;
import com.nexus.canvas.domain.work.NodeId;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class NodeAttachmentRepositoryImpl implements NodeAttachmentRepository {
    private final NodeAttachmentJpaRepository nodeAttachmentJpaRepository;

    @Override
    public NodeAttachment save(NodeAttachment attachment) {
        return nodeAttachmentJpaRepository.save(attachment);
    }

    @Override
    public Optional<NodeAttachment> findById(NodeAttachmentId id) {
        return nodeAttachmentJpaRepository.findById(id);
    }

    @Override
    public Optional<NodeAttachment> findByNodeAndFile(NodeId nodeId, FileId fileId) {
        return nodeAttachmentJpaRepository.findByNodeAndFile(nodeId.value(), fileId.value());
    }

    @Override
    public List<NodeAttachment> findAllByNode(NodeId nodeId) {
        return nodeAttachmentJpaRepository.findAllByNode(nodeId.value());
    }

    @Override
    public List<NodeId> findNodeIdsByFile(FileId fileId) {
        return nodeAttachmentJpaRepository.findNodeIdsByFile(fileId.value()).stream()
                .map(NodeId::new)
                .toList();
    }

    @Override
    public void delete(NodeAttachment attachment) {
        nodeAttachmentJpaRepository.delete(attachment);
    }
}
