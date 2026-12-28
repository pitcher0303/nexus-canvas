package com.nexus.canvas.application.work.query;

import com.nexus.canvas.domain.work.NodeId;

/// 노드의 첨부 파일 수 (직접 올린 것 + 대화에서 온 것 - 뺀 것). 파일이 없는 노드는 돌려주지 않는다.
public record NodeFileCount(NodeId nodeId, long count) {
}
