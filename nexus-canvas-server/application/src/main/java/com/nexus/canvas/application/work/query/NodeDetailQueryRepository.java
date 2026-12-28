package com.nexus.canvas.application.work.query;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import java.util.List;

/// 노드 상세 화면 조회 포트 (구현은 infrastructure, QueryDSL). 읽기 전용이다.
///
/// 대화에서 온 항목(대화 항목, 대화 파일)은 **보는 사람(viewer)이 멤버인 방**의 것만 돌려준다.
/// 그렇지 않으면 내가 못 보는 DM·그룹 대화가 노드를 통해 새어 나간다.
public interface NodeDetailQueryRepository {

    /// 노드의 활동을 최신순으로: 시스템 기록·댓글과 이 노드를 언급·연결한 메시지(대화 항목, 내가 속한 방만).
    /// 같은 메시지가 여러 방식으로 엮였으면 한 줄로 합치고 LINK > MENTION > THREAD 순으로 고른다.
    /// 그 노드의 스레드 안에서 그 노드를 언급한 메시지는 색인에서 이미 빠져 있다.
    List<ActivityView> findActivities(NodeId nodeId, UserId viewer);

    /// 노드의 첨부 파일: 직접 올린 파일 + 대화에서 온 파일(내가 속한 방만) - 노드에서 뺀 것.
    List<NodeFileView> findFiles(NodeId nodeId, UserId viewer);

    /// 한 스페이스의 노드별 파일 수. [#findFiles]와 같은 조건으로 센다. 파일이 없는 노드는 뺀다.
    List<NodeFileCount> countFiles(SpaceId spaceId, UserId viewer);
}
