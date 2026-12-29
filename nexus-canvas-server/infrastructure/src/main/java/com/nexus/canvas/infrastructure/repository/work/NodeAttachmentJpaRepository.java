package com.nexus.canvas.infrastructure.repository.work;

import com.nexus.canvas.domain.work.NodeAttachment;
import com.nexus.canvas.domain.work.NodeAttachmentId;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface NodeAttachmentJpaRepository extends JpaRepository<NodeAttachment, NodeAttachmentId> {

    @Query("select a from NodeAttachment a where a.nodeId.value = :nodeId and a.fileId.value = :fileId")
    Optional<NodeAttachment> findByNodeAndFile(@Param("nodeId") String nodeId, @Param("fileId") String fileId);

    @Query("select a from NodeAttachment a where a.nodeId.value = :nodeId order by a.at")
    List<NodeAttachment> findAllByNode(@Param("nodeId") String nodeId);

    @Query("select distinct a.nodeId.value from NodeAttachment a where a.fileId.value = :fileId")
    List<String> findNodeIdsByFile(@Param("fileId") String fileId);
}
