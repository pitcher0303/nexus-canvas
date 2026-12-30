package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.space.SpaceId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

/// 한 스페이스의 (삭제되지 않은) 노드를 상위·하위로 훑는 도구. NodeTree가 한 번 쓰고 버린다.
/// 노드의 상위·순서 키는 바뀔 수 있으므로 형제·하위는 부를 때마다 지금 상태로 계산한다 (키 순, 같으면 id 순).
final class NodeTracer {

    private final Map<NodeId, Node> byId = new HashMap<>();

    NodeTracer(SpaceId spaceId, Collection<Node> nodes) {
        for (Node node : nodes) {
            Guard.check(node.getSpaceId().equals(spaceId), "다른 스페이스의 노드가 섞여 있습니다");
            Guard.check(!node.isDeleted(), "삭제된 노드는 트리에 넣을 수 없습니다");
            byId.put(node.getId(), node);
        }
    }

    void add(Node node) {
        byId.put(node.getId(), node);
    }

    Optional<Node> find(NodeId id) {
        return Optional.ofNullable(byId.get(id));
    }

    Node require(NodeId id) {
        return find(id).orElseThrow(() -> new DomainException.NotFound("노드를 찾을 수 없습니다"));
    }

    /// 같은 상위 아래의 노드를 순서대로. parentId가 null이면 루트 노드.
    List<Node> siblings(NodeId parentId) {
        return byId.values().stream()
                .filter(n -> Objects.equals(n.getParentId(), parentId))
                .sorted(Comparator.comparing(Node::getRank).thenComparing(n -> n.getId().value()))
                .toList();
    }

    /// 하위 전체 (손자 포함, 트리 순서)
    List<Node> descendants(NodeId id) {
        List<Node> out = new ArrayList<>();
        for (Node child : siblings(id)) {
            out.add(child);
            out.addAll(descendants(child.getId()));
        }
        return out;
    }

    /// 상위 체인 (루트 노드부터 바로 위 상위까지). 끊긴 상위·순환은 거기서 멈춘다.
    List<Node> ancestors(NodeId id) {
        List<Node> out = new ArrayList<>();
        Set<NodeId> seen = new HashSet<>();
        Node current = byId.get(id);
        while (current != null && current.getParentId() != null && seen.add(current.getId())) {
            current = byId.get(current.getParentId());
            if (current != null) {
                out.addFirst(current);
            }
        }
        return out;
    }
}
