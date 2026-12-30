package com.nexus.canvas.was.web.focus;

import com.nexus.canvas.application.focus.FocusCommandService;
import com.nexus.canvas.application.focus.FocusCommandService.AddFocus;
import com.nexus.canvas.application.focus.FocusCommandService.UpdateFocus;
import com.nexus.canvas.application.focus.FocusQueryService;
import com.nexus.canvas.domain.focus.ChecklistDraft;
import com.nexus.canvas.domain.focus.FocusId;
import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import com.nexus.canvas.was.web.focus.FocusDtos.AddFocusRequest;
import com.nexus.canvas.was.web.focus.FocusDtos.AddedResponse;
import com.nexus.canvas.was.web.focus.FocusDtos.FocusResponse;
import com.nexus.canvas.was.web.focus.FocusDtos.UpdateFocusRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/// 포커스(내 할 일) API. 본인 것만 읽고 쓴다.
@Tag(name = "Focus", description = "포커스(내 할 일). 본인 것만 조회·수정한다.")
@RestController
@RequestMapping("/api/focuses")
@RequiredArgsConstructor
public class FocusController {
    private final FocusCommandService commands;
    private final FocusQueryService queries;

    @Operation(summary = "내 포커스 목록 조회", description = "내 포커스 전체를 날짜순으로 돌려준다.")
    @GetMapping
    List<FocusResponse> myFocuses(@NexusUserPrincipal NexusUser me) {
        return queries.myFocuses(me.userId()).stream().map(FocusResponse::from).toList();
    }

    @Operation(
            summary = "포커스 추가",
            description = "새로 만들면 201, 같은 날 같은 제목의 미완료 포커스가 있으면 연결 노드만 합쳐 200(duplicated=true)으로 돌려준다."
    )
    @PostMapping
    ResponseEntity<AddedResponse> add(@NexusUserPrincipal NexusUser me,
                                      @RequestBody AddFocusRequest request) {
        FocusCommandService.Added added = commands.add(me.userId(), new AddFocus(request.title(), request.date(),
                request.end(), FocusDtos.nodeIds(request.nodeIds())));
        return ResponseEntity.status(added.duplicated() ? HttpStatus.OK : HttpStatus.CREATED)
                .body(AddedResponse.from(added));
    }

    @Operation(
            summary = "포커스 수정",
            description = "보낸 필드만 수정한다(null은 유지). date만 보내면 기간 길이를 유지한 채 옮기고, memo를 빈 문자열로 보내면 메모를 지운다."
    )
    @PatchMapping("/{id}")
    FocusResponse update(@NexusUserPrincipal NexusUser me,
                         @Parameter(description = "포커스 ID") @PathVariable String id,
                         @RequestBody UpdateFocusRequest request) {
        List<ChecklistDraft> checklist = request.checklist() == null ? null
                : request.checklist().stream().map(FocusDtos.ChecklistItemRequest::toDraft).toList();
        return FocusResponse.from(commands.update(me.userId(), new FocusId(id), new UpdateFocus(
                request.title(), request.done(), request.date(), request.end(),
                FocusDtos.nodeIds(request.nodeIds()), request.memo(), checklist)));
    }

    @Operation(summary = "포커스 삭제")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@NexusUserPrincipal NexusUser me,
                @Parameter(description = "포커스 ID") @PathVariable String id) {
        commands.delete(me.userId(), new FocusId(id));
    }

    /// 밀린 포커스를 오늘로 옮기고, 옮긴 것만 돌려준다.
    @Operation(
            summary = "밀린 포커스를 오늘로 이동",
            description = "끝난 날이 오늘(Asia/Seoul)보다 앞선 미완료 포커스를 오늘로 옮기고, 옮긴 항목만 돌려준다."
    )
    @PostMapping("/overdue-to-today")
    List<FocusResponse> overdueToToday(@NexusUserPrincipal NexusUser me) {
        return commands.overdueToToday(me.userId()).stream().map(FocusResponse::from).toList();
    }
}
