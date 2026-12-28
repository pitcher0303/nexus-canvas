package com.nexus.canvas.domain.focus;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.work.NodeId;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

/// 포커스를 만드는 도메인 서비스 (프론트 `addTodo`).
/// 같은 날 같은 제목의 미완료 포커스가 이미 있으면 새로 만들지 않고 연결 노드만 합친다.
/// 겹치는지 보려면 저장소가 필요하므로 후보는 서비스가 찾아 넘긴다.
public final class FocusFactory {

    private FocusFactory() {
    }

    /// `sameDayOpen`은 같은 주인의 그 날(시작일) 미완료 포커스들이다.
    public static AddResult add(UserId ownerId, String title, LocalDate date, LocalDate end,
                                Collection<NodeId> nodeIds, List<Focus> sameDayOpen) {
        String trimmed = Guard.text(title, "제목이 필요합니다");
        for (Focus candidate : sameDayOpen) {
            if (candidate.getOwnerId().equals(ownerId) && !candidate.isDone()
                    && candidate.getTitle().equals(trimmed) && candidate.getPeriod().date().equals(date)) {
                candidate.link(nodeIds);
                candidate.link(Focus.referencedNodeIds(trimmed));
                return new AddResult(candidate, true);
            }
        }
        return new AddResult(Focus.create(ownerId, trimmed, new FocusPeriod(date, end), nodeIds), false);
    }

    /// 만든 결과. duplicated가 true면 기존 포커스에 합친 것이다 (응답 200, 새로 만들면 201).
    public record AddResult(Focus focus, boolean duplicated) {
    }
}
