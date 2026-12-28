package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.messaging.MessageId;
import java.util.List;

/// 노드에서 숨긴 대화 파일 저장소 (구현은 infrastructure).
public interface NodeFileHiddenRepository {

    NodeFileHidden save(NodeFileHidden hidden);

    boolean exists(NodeId nodeId, MessageId messageId, FileId fileId);

    /// 노드 첨부 목록을 만들 때 대화 파일에서 뺄 것을 찾는다.
    List<NodeFileHidden> findAllByNode(NodeId nodeId);
}
