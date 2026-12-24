package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.StageId;

/**
 * 노드를 만들 때 받는 값. priority가 null이면 MID, period가 null이면 기간 없음.
 */
public record NodeDraft(
        SpaceId spaceId,
        NodeId parentId,
        String title,
        String desc,
        StageId stageId,
        UserId assigneeId,
        Priority priority,
        NodePeriod period,
        MessageId originMessageId) {
}
