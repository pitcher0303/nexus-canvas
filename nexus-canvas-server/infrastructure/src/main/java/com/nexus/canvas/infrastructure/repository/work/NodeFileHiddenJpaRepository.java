package com.nexus.canvas.infrastructure.repository.work;

import com.nexus.canvas.domain.work.NodeFileHidden;
import com.nexus.canvas.domain.work.NodeFileHiddenId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface NodeFileHiddenJpaRepository extends JpaRepository<NodeFileHidden, NodeFileHiddenId> {

    @Query("select count(h) > 0 from NodeFileHidden h where h.nodeId.value = :nodeId "
            + "and h.messageId.value = :messageId and h.fileId.value = :fileId")
    boolean existsByNodeMessageFile(@Param("nodeId") String nodeId, @Param("messageId") String messageId,
                                    @Param("fileId") String fileId);

    @Query("select h from NodeFileHidden h where h.nodeId.value = :nodeId")
    List<NodeFileHidden> findAllByNode(@Param("nodeId") String nodeId);
}
