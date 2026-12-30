package com.nexus.canvas.was.web.focus;

import com.nexus.canvas.application.focus.FocusCommandService.Added;
import com.nexus.canvas.application.focus.FocusView;
import com.nexus.canvas.domain.focus.ChecklistDraft;
import com.nexus.canvas.domain.focus.ChecklistItemId;
import com.nexus.canvas.domain.work.NodeId;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;
import java.util.List;

/// 포커스 API의 요청·응답 모양. 응답은 도메인 ID(record)를 글자로 풀어 내보낸다.
public final class FocusDtos {

    private FocusDtos() {
    }

    /// `end`가 `date`보다 늦지 않으면 하루짜리다. 제목 속 `#[NX-12](id)`는 연결 노드에 더해진다.
    @Schema(description = "포커스 추가 요청")
    public record AddFocusRequest(
            @Schema(description = "제목 (제목 속 #[NX-12](id)도 연결 노드에 포함)") String title,
            @Schema(description = "시작일") LocalDate date,
            @Schema(description = "종료일 (생략하거나 date보다 늦지 않으면 하루짜리)") LocalDate end,
            @Schema(description = "연결할 노드 ID 목록") List<String> nodeIds
    ) {
    }

    /// 보낸 필드만 바꾼다 (null은 바꾸지 않음). `date`만 보내면 기간 길이를 유지하며 옮긴다.
    /// `memo`가 빈 문자열이면 메모를 지운다. `checklist`는 통째로 바꾼다 (글이 빈 줄은 빠진다).
    @Schema(description = "포커스 수정 요청 (보낸 필드만 변경)")
    public record UpdateFocusRequest(
            @Schema(description = "제목") String title,
            @Schema(description = "완료 여부") Boolean done,
            @Schema(description = "시작일 (단독 전달 시 기간 길이 유지)") LocalDate date,
            @Schema(description = "종료일") LocalDate end,
            @Schema(description = "연결 노드 ID 목록 (전체 교체)") List<String> nodeIds,
            @Schema(description = "메모 (빈 문자열이면 삭제)") String memo,
            @Schema(description = "체크리스트 (전체 교체)") List<ChecklistItemRequest> checklist
    ) {
    }

    /// `id`가 있고 이미 있는 항목이면 같은 항목으로 본다. 없으면 새 항목이다 (id는 서버가 만든다).
    /// `done`은 `Boolean`이다. 원시 `boolean`이면 본문에 `done`이 없을 때 Jackson 3이 400으로 거부한다.
    @Schema(description = "체크리스트 항목 요청")
    public record ChecklistItemRequest(
            @Schema(description = "기존 항목 ID (새 항목이면 생략)") String id,
            @Schema(description = "항목 내용") String text,
            @Schema(description = "완료 여부") Boolean done
    ) {

        ChecklistDraft toDraft() {
            return new ChecklistDraft(id == null || id.isBlank() ? null : new ChecklistItemId(id), text,
                    Boolean.TRUE.equals(done));
        }
    }

    @Schema(description = "체크리스트 항목")
    public record ChecklistItemResponse(String id, String text, boolean done) {
    }

    @Schema(description = "포커스 응답")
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
    @Schema(description = "포커스 추가 응답")
    public record AddedResponse(
            FocusResponse focus,
            @Schema(description = "기존 미완료 포커스에 합쳐졌는지 여부") boolean duplicated
    ) {

        static AddedResponse from(Added added) {
            return new AddedResponse(FocusResponse.from(added.focus()), added.duplicated());
        }
    }

    static List<NodeId> nodeIds(List<String> values) {
        return values == null ? null : values.stream().map(NodeId::new).toList();
    }
}
