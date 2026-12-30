package com.nexus.canvas.application.work;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.space.StageId;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.Priority;
import java.time.LocalDate;

/// 노드 한 줄. `key`는 표시 키(`NX-104` = 스페이스 키 + 번호)로, 저장하지 않고 조립한다.
/// 트리는 쓰는 쪽이 `parentId`로 묶고 `rank`(순서 키, 문자열 사전순)로 정렬해 만든다.
/// 진행률·스프린트는 저장하지도 담지도 않는다 (필요할 때 계산).
public record NodeView(
        NodeId id,
        SpaceId spaceId,
        String key,
        int number,
        NodeId parentId,
        String rank,
        String title,
        String desc,
        StageId stageId,
        UserId assigneeId,
        Priority priority,
        LocalDate start,
        LocalDate due,
        boolean deleted) {

    public static NodeView of(SpaceKey spaceKey, Node node) {
        return new NodeView(node.getId(), node.getSpaceId(), spaceKey.nodeKey(node.getNumber()), node.getNumber(),
                node.getParentId(), node.getRank(), node.getTitle(), node.getDesc(), node.getStageId(),
                node.getAssigneeId(), node.getPriority(), node.getPeriod().start(), node.getPeriod().due(),
                node.isDeleted());
    }
}
