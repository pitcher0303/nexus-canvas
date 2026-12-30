package com.nexus.canvas.application.work;

import com.nexus.canvas.application.realtime.RealtimeEvent;
import com.nexus.canvas.application.realtime.RealtimePublisher;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceEvent;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceMember;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.util.Collection;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/// 노드 실시간 알림 리스너. 노드가 바뀌면 **커밋된 뒤** 그 스페이스 멤버 전원에게 `node.changed`를 보낸다.
///
/// - [NodesChanged]: 서비스가 알린 노드들을 커밋된 최신 값으로 읽어 보낸다 (삭제된 노드는 `deleted`로).
/// - [SpaceEvent.KeyChanged]: 표시 키(`NX-12`)가 모든 노드에서 바뀌므로 스페이스의 노드 전부를 보낸다.
/// - 받는 사람마다 값이 같아서 같은 내용을 멤버 모두에게 보낸다. 보낸 사람에게도 간다 (다른 탭을 위해).
/// - 알림이 실패해도 이미 커밋된 일은 되돌리지 않는다. 놓친 것은 REST로 다시 읽는다.
@Slf4j
@Component
@RequiredArgsConstructor
class NodeRealtimeListener {
    private final NodeRepository nodes;
    private final SpaceRepository spaces;
    private final RealtimePublisher publisher;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    void on(NodesChanged event) {
        try {
            send(event.spaceId(), event.actor(), nodes.findAllByIds(event.nodeIds()));
        } catch (RuntimeException e) {
            log.warn("노드 실시간 알림을 보내지 못했습니다: {}", event.spaceId(), e);
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    void on(SpaceEvent.KeyChanged event) {
        try {
            send(event.spaceId(), null, nodes.findAllBySpace(event.spaceId()));
        } catch (RuntimeException e) {
            log.warn("스페이스 키 변경 알림을 보내지 못했습니다: {}", event.spaceId(), e);
        }
    }

    private void send(SpaceId spaceId, UserId actor, Collection<Node> changed) {
        if (changed.isEmpty()) {
            return;
        }
        Space space = spaces.findById(spaceId).orElse(null);
        if (space == null) {
            return;
        }
        List<NodeView> views = changed.stream().map(node -> NodeView.of(space.getKey(), node)).toList();
        List<UserId> members = space.getMembers().stream().map(SpaceMember::getUserId).toList();
        publisher.sendToUsers(members, new RealtimeEvent.NodeChanged(spaceId, actor, views));
    }
}
