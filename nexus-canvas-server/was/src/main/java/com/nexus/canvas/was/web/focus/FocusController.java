package com.nexus.canvas.was.web.focus;

import com.nexus.canvas.application.focus.FocusCommandService;
import com.nexus.canvas.application.focus.FocusCommandService.AddFocus;
import com.nexus.canvas.application.focus.FocusCommandService.UpdateFocus;
import com.nexus.canvas.application.focus.FocusQueryService;
import com.nexus.canvas.domain.focus.ChecklistDraft;
import com.nexus.canvas.domain.focus.FocusId;
import com.nexus.canvas.was.security.AuthenticatedUser;
import com.nexus.canvas.was.web.focus.FocusDtos.AddFocusRequest;
import com.nexus.canvas.was.web.focus.FocusDtos.AddedResponse;
import com.nexus.canvas.was.web.focus.FocusDtos.FocusResponse;
import com.nexus.canvas.was.web.focus.FocusDtos.UpdateFocusRequest;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
@RestController
@RequestMapping("/api/focuses")
@RequiredArgsConstructor
public class FocusController {
    private final FocusCommandService commands;
    private final FocusQueryService queries;

    @GetMapping
    List<FocusResponse> myFocuses(@AuthenticationPrincipal AuthenticatedUser me) {
        return queries.myFocuses(me.userId()).stream().map(FocusResponse::from).toList();
    }

    @PostMapping
    ResponseEntity<AddedResponse> add(@AuthenticationPrincipal AuthenticatedUser me,
                                      @RequestBody AddFocusRequest request) {
        FocusCommandService.Added added = commands.add(me.userId(), new AddFocus(request.title(), request.date(),
                request.end(), FocusDtos.nodeIds(request.nodeIds())));
        return ResponseEntity.status(added.duplicated() ? HttpStatus.OK : HttpStatus.CREATED)
                .body(AddedResponse.from(added));
    }

    @PatchMapping("/{id}")
    FocusResponse update(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                         @RequestBody UpdateFocusRequest request) {
        List<ChecklistDraft> checklist = request.checklist() == null ? null
                : request.checklist().stream().map(FocusDtos.ChecklistItemRequest::toDraft).toList();
        return FocusResponse.from(commands.update(me.userId(), new FocusId(id), new UpdateFocus(
                request.title(), request.done(), request.date(), request.end(),
                FocusDtos.nodeIds(request.nodeIds()), request.memo(), checklist)));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id) {
        commands.delete(me.userId(), new FocusId(id));
    }

    /// 밀린 포커스를 오늘로 옮기고, 옮긴 것만 돌려준다.
    @PostMapping("/overdue-to-today")
    List<FocusResponse> overdueToToday(@AuthenticationPrincipal AuthenticatedUser me) {
        return commands.overdueToToday(me.userId()).stream().map(FocusResponse::from).toList();
    }
}
