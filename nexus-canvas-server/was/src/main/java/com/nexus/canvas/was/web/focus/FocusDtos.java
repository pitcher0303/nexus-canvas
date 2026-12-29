package com.nexus.canvas.was.web.focus;

import com.nexus.canvas.application.focus.FocusCommandService.Added;
import com.nexus.canvas.application.focus.FocusView;
import com.nexus.canvas.domain.focus.ChecklistDraft;
import com.nexus.canvas.domain.focus.ChecklistItemId;
import com.nexus.canvas.domain.work.NodeId;
import java.time.LocalDate;
import java.util.List;

/// 포커스 API의 요청·응답 모양. 응답은 도메인 ID(record)를 글자로 풀어 내보낸다.
public final class FocusDtos {

    private FocusDtos() {
    }

    /// `end`가 `date`보다 늦지 않으면 하루짜리다. 제목 속 `#[NX-12](id)`는 연결 노드에 더해진다.
    public record AddFocusRequest(String title, LocalDate date, LocalDate end, List<String> nodeIds) {
    }

    /// 보낸 필드만 바꾼다 (null은 바꾸지 않음). `date`만 보내면 기간 길이를 유지하며 옮긴다.
    /// `memo`가 빈 문자열이면 메모를 지운다. `checklist`는 통째로 바꾼다 (글이 빈 줄은 빠진다).
    public record UpdateFocusRequest(String title, Boolean done, LocalDate date, LocalDate end,
                                     List<String> nodeIds, String memo, List<ChecklistItemRequest> checklist) {
    }

    /// `id`가 있고 이미 있는 항목이면 같은 항목으로 본다. 없으면 새 항목이다 (id는 서버가 만든다).
    /// `done`은 `Boolean`이다. 원시 `boolean`이면 본문에 `done`이 없을 때 Jackson 3이 400으로 거부한다.
    public record ChecklistItemRequest(String id, String text, Boolean done) {

        ChecklistDraft toDraft() {
            return new ChecklistDraft(id == null || id.isBlank() ? null : new ChecklistItemId(id), text,
                    Boolean.TRUE.equals(done));
        }
    }

    public record ChecklistItemResponse(String id, String text, boolean done) {
    }

    public record FocusResponse(String id, String ownerId, String title, LocalDate date, LocalDate end,
                                boolean done, List<String> nodeIds, String memo,
                                List<ChecklistItemResponse> checklist) {

        static FocusResponse from(FocusView view) {
            return new FocusResponse(view.id().value(), view.ownerId().value(), view.title(), view.date(),
                    view.end(), view.done(), view.nodeIds().stream().map(NodeId::value).toList(), view.memo(),
                    view.checklist().stream()
                            .map(item -> new ChecklistItemResponse(item.id().value(), item.text(), item.done()))
                            .toList());
        }
    }

    /// 새로 만들면 201, 같은 날 같은 제목의 미완료 포커스에 합치면 200 (`duplicated: true`)
    public record AddedResponse(FocusResponse focus, boolean duplicated) {

        static AddedResponse from(Added added) {
            return new AddedResponse(FocusResponse.from(added.focus()), added.duplicated());
        }
    }

    static List<NodeId> nodeIds(List<String> values) {
        return values == null ? null : values.stream().map(NodeId::new).toList();
    }
}
