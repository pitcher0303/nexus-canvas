package com.nexus.canvas.application.work;

import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.application.work.query.ActivityView;
import com.nexus.canvas.application.work.query.NodeDetailQueryRepository;
import com.nexus.canvas.application.work.query.NodeFileCount;
import com.nexus.canvas.application.work.query.NodeFileView;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 노드를 읽는 유스케이스. 읽기는 스페이스 멤버만 (노드 목록은 전역 관리자도 볼 수 있다).
/// 노드 목록은 조인이 없어서 애그리거트를 그대로 View로 바꾼다. 대화·파일이 엮이는 상세는 조회 포트가 읽는다.
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class NodeQueryService {
    private final NodeRepository nodeRepository;
    private final NodeDetailQueryRepository nodeDetailQueryRepository;
    private final SpaceAccess access;

    /// 삭제되지 않은 노드 전부. 트리는 쓰는 쪽이 `parentId`·`order`로 만든다.
    public List<NodeView> nodes(UserId viewer, SpaceId spaceId) {
        Space space = access.requireMemberOrAdmin(spaceId, viewer);
        return NodeChanges.views(space.getKey(), nodeRepository.findAllActiveBySpace(spaceId));
    }

    /// 삭제된 노드 (되살리기 화면)
    public List<NodeView> deletedNodes(UserId viewer, SpaceId spaceId) {
        Space space = access.requireMemberOrAdmin(spaceId, viewer);
        return NodeChanges.views(space.getKey(), nodeRepository.findAllBySpace(spaceId).stream()
                .filter(Node::isDeleted).toList());
    }

    public NodeView node(UserId viewer, NodeId id) {
        Node node = load(id);
        Space space = access.requireMemberOrAdmin(node.getSpaceId(), viewer);
        return NodeView.of(space.getKey(), node);
    }

    /// 노드의 활동 (최신순). 대화 항목은 보는 사람이 멤버인 방의 것만 담는다.
    public List<ActivityView> activities(UserId viewer, NodeId id) {
        access.requireMember(load(id).getSpaceId(), viewer);
        return nodeDetailQueryRepository.findActivities(id, viewer);
    }

    public List<NodeFileView> files(UserId viewer, NodeId id) {
        access.requireMember(load(id).getSpaceId(), viewer);
        return nodeDetailQueryRepository.findFiles(id, viewer);
    }

    /// 노드별 파일 수 (파일이 없는 노드는 뺀다)
    public List<NodeFileCount> fileCounts(UserId viewer, SpaceId spaceId) {
        access.requireMember(spaceId, viewer);
        return nodeDetailQueryRepository.countFiles(spaceId, viewer);
    }

    private Node load(NodeId id) {
        return nodeRepository.findById(id)
                .orElseThrow(() -> new DomainException.NotFound("노드를 찾을 수 없습니다"));
    }
}
