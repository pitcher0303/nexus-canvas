package com.nexus.canvas.was.web.work;

import com.nexus.canvas.application.space.SprintService;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SprintId;
import com.nexus.canvas.domain.work.SprintRemovalMode;
import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import com.nexus.canvas.was.web.work.NodeDtos.SprintRemovalResponse;
import com.nexus.canvas.was.web.work.NodeDtos.SprintRequest;
import com.nexus.canvas.was.web.work.NodeDtos.SprintResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/// 스프린트 API. 스프린트는 노드에 저장하지 않고, 노드 시작일이 들어가는 스프린트가 그 노드의 스프린트다.
@Tag(name = "Sprint", description = "스페이스 스프린트 일정 관리.")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SprintController {
    private final SprintService sprints;

    @Operation(summary = "스페이스 스프린트 목록 조회")
    @GetMapping("/spaces/{spaceId}/sprints")
    List<SprintResponse> sprints(@NexusUserPrincipal NexusUser me,
                                 @Parameter(description = "스페이스 ID") @PathVariable String spaceId) {
        return sprints.sprints(me.userId(), new SpaceId(spaceId)).stream().map(SprintResponse::from).toList();
    }

    @Operation(summary = "스프린트 생성")
    @PostMapping("/spaces/{spaceId}/sprints")
    @ResponseStatus(HttpStatus.CREATED)
    SprintResponse create(@NexusUserPrincipal NexusUser me,
                          @Parameter(description = "스페이스 ID") @PathVariable String spaceId,
                          @RequestBody SprintRequest request) {
        return SprintResponse.from(sprints.create(me.userId(), new SpaceId(spaceId), request.name(),
                request.start(), request.end()));
    }

    @Operation(summary = "스프린트 수정")
    @PutMapping("/sprints/{id}")
    SprintResponse update(@NexusUserPrincipal NexusUser me,
                          @Parameter(description = "스프린트 ID") @PathVariable String id,
                          @RequestBody SprintRequest request) {
        return SprintResponse.from(sprints.update(me.userId(), new SprintId(id), request.name(),
                request.start(), request.end()));
    }

    /// `nodes`: keep(기본, 노드 기간 그대로) / next(다음 스프린트 시작일로 길이 유지해 이동) / backlog(기간 비움)
    @Operation(summary = "스프린트 삭제", description = "nodes 옵션에 따라 포함 노드의 기간을 유지(keep), 다음 스프린트로 이동(next), 또는 비움(backlog) 처리한다.")
    @DeleteMapping("/sprints/{id}")
    SprintRemovalResponse delete(@NexusUserPrincipal NexusUser me,
                                 @Parameter(description = "스프린트 ID") @PathVariable String id,
                                 @Parameter(description = "포함 노드 처리 방식 (keep, next, backlog)") @RequestParam(defaultValue = "keep") String nodes) {
        return SprintRemovalResponse.from(sprints.delete(me.userId(), new SprintId(id), mode(nodes)));
    }

    private static SprintRemovalMode mode(String value) {
        try {
            return SprintRemovalMode.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new DomainException.Invalid("nodes는 keep, next, backlog 중 하나입니다");
        }
    }
}
