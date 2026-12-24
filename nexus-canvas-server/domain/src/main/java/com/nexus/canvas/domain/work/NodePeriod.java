package com.nexus.canvas.domain.work;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.time.LocalDate;

/**
 * 노드 기간. 시작·마감은 각각 없을 수 있다.
 * 시작이 마감보다 늦으면 마감을 시작에 맞춘다 (프론트 fixPeriod와 같은 규칙).
 */
@Embeddable
public record NodePeriod(
        @Column(name = "start_date") LocalDate start,
        @Column(name = "due_date") LocalDate due) {

    public NodePeriod {
        if (start != null && due != null && start.isAfter(due)) {
            due = start;
        }
    }

    public static NodePeriod none() {
        return new NodePeriod(null, null);
    }

    public boolean isEmpty() {
        return start == null && due == null;
    }
}
