package com.nexus.canvas.domain.work;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/// NodeTree가 바뀐 노드를 모으는 도구. 같은 노드를 여러 번 넣어도 한 번만 담는다.
final class ChangeSet {

    private final Set<Node> updated = new LinkedHashSet<>();
    private final Set<Node> created = new LinkedHashSet<>();
    private final Set<Node> reopened = new LinkedHashSet<>();
    private final Set<Node> completed = new LinkedHashSet<>();
    private final Set<Node> deleted = new LinkedHashSet<>();
    private final Set<Node> restored = new LinkedHashSet<>();

    void touch(Node node) {
        updated.add(node);
    }

    void created(Node node) {
        updated.add(node);
        created.add(node);
    }

    void reopened(Node node) {
        updated.add(node);
        reopened.add(node);
    }

    void completed(Node node) {
        updated.add(node);
        completed.add(node);
    }

    void deleted(Node node) {
        updated.add(node);
        deleted.add(node);
    }

    void restored(Node node) {
        updated.add(node);
        restored.add(node);
    }

    TreeChange build() {
        return new TreeChange(List.copyOf(updated), List.copyOf(created), List.copyOf(reopened),
                List.copyOf(completed), List.copyOf(deleted), List.copyOf(restored));
    }
}
