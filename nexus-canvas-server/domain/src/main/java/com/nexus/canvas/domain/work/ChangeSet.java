package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.StageId;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/// NodeTree가 바뀐 노드와 일어난 일을 모으는 도구. 같은 노드를 여러 번 넣어도 한 번만 담는다.
/// actor와 at은 이벤트에 붙는다 (누가, 언제).
final class ChangeSet {

    private final UserId actor;
    private final Instant at;
    private final Set<Node> updated = new LinkedHashSet<>();
    private final Set<Node> created = new LinkedHashSet<>();
    private final Set<Node> reopened = new LinkedHashSet<>();
    private final Set<Node> completed = new LinkedHashSet<>();
    private final Set<Node> deleted = new LinkedHashSet<>();
    private final Set<Node> restored = new LinkedHashSet<>();
    private final List<NodeEvent> events = new ArrayList<>();

    ChangeSet(UserId actor, Instant at) {
        this.actor = Guard.required(actor, "실행한 사용자가 필요합니다");
        this.at = Guard.required(at, "실행 시각이 필요합니다");
    }

    void touch(Node node) {
        updated.add(node);
    }

    void created(Node node) {
        updated.add(node);
        created.add(node);
    }

    void stageChanged(Node node, StageId from, StageId to) {
        updated.add(node);
        events.add(new NodeEvent.StageChanged(node.getId(), node.getSpaceId(), from, to, actor, at));
    }

    void assigned(Node node, UserId from, UserId to) {
        updated.add(node);
        events.add(new NodeEvent.Assigned(node.getId(), node.getSpaceId(), from, to, actor, at));
    }

    void reopened(Node node) {
        updated.add(node);
        reopened.add(node);
        events.add(new NodeEvent.Reopened(node.getId(), node.getSpaceId(), actor, at));
    }

    void completed(Node node) {
        updated.add(node);
        completed.add(node);
        events.add(new NodeEvent.Completed(node.getId(), node.getSpaceId(), actor, at));
    }

    void deleted(Node node) {
        updated.add(node);
        deleted.add(node);
        events.add(new NodeEvent.Deleted(node.getId(), node.getSpaceId(), actor, at));
    }

    void restored(Node node) {
        updated.add(node);
        restored.add(node);
        events.add(new NodeEvent.Restored(node.getId(), node.getSpaceId(), actor, at));
    }

    NodeGraphChange build() {
        return new NodeGraphChange(List.copyOf(updated), List.copyOf(created), List.copyOf(reopened),
                List.copyOf(completed), List.copyOf(deleted), List.copyOf(restored), List.copyOf(events));
    }
}
