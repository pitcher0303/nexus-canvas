package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.file.FileId;
import java.util.List;
import java.util.Optional;

/// 노드 첨부 저장소 (구현은 infrastructure).
public interface NodeAttachmentRepository {

    NodeAttachment save(NodeAttachment attachment);

    Optional<NodeAttachment> findById(NodeAttachmentId id);

    /// 같은 파일이 이미 붙었는지 볼 때 쓴다.
    Optional<NodeAttachment> findByNodeAndFile(NodeId nodeId, FileId fileId);

    List<NodeAttachment> findAllByNode(NodeId nodeId);

    /// 이 파일이 직접 붙은 노드 목록. 파일 내려받기 권한 확인(`FileAccessPolicy`)에 쓴다.
    List<NodeId> findNodeIdsByFile(FileId fileId);

    /// 지운다. 지울 때 [NodeAttachment#detach]가 기록한 이벤트가 발행된다.
    void delete(NodeAttachment attachment);
}
