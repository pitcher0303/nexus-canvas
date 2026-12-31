package com.nexus.canvas.was.web.space;

import com.nexus.canvas.application.space.SpaceCommandService;
import com.nexus.canvas.application.space.SpaceQueryService;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.space.StageId;
import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import com.nexus.canvas.was.web.space.SpaceDtos.AddStageRequest;
import com.nexus.canvas.was.web.space.SpaceDtos.ChangeMemberRoleRequest;
import com.nexus.canvas.was.web.space.SpaceDtos.CreateSpaceRequest;
import com.nexus.canvas.was.web.space.SpaceDtos.SetMembersRequest;
import com.nexus.canvas.was.web.space.SpaceDtos.SpaceResponse;
import com.nexus.canvas.was.web.space.SpaceDtos.UpdateSpaceRequest;
import com.nexus.canvas.was.web.space.SpaceDtos.UpdateStageRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/// 스페이스 API. 컨트롤러는 요청을 도메인 값으로 바꾸고 서비스를 부를 뿐이다 (규칙·권한은 서비스와 도메인).
/// 응답은 모두 바뀐 스페이스 하나(`SpaceResponse`)다.
@Tag(name = "Space", description = "스페이스·멤버·스테이지·보관 관리.")
@RestController
@RequestMapping("/api/spaces")
@RequiredArgsConstructor
public class SpaceController {
    private final SpaceCommandService commands;
    private final SpaceQueryService queries;

    @Operation(summary = "내 스페이스 목록 조회")
    @GetMapping
    List<SpaceResponse> mySpaces(@NexusUserPrincipal NexusUser me) {
        return queries.mySpaces(me.userId()).stream().map(SpaceResponse::from).toList();
    }

    @Operation(summary = "스페이스 상세 조회")
    @GetMapping("/{id}")
    SpaceResponse space(@NexusUserPrincipal NexusUser me,
                        @Parameter(description = "스페이스 ID") @PathVariable String id) {
        return SpaceResponse.from(queries.space(me.userId(), new SpaceId(id)));
    }

    @Operation(summary = "스페이스 생성")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    SpaceResponse create(@NexusUserPrincipal NexusUser me, @RequestBody CreateSpaceRequest request) {
        return SpaceResponse.from(commands.create(me.userId(), new SpaceCommandService.CreateSpace(
                new SpaceKey(upper(request.key())), request.name(), request.desc(),
                SpaceDtos.userIds(request.memberIds()), Boolean.TRUE.equals(request.openToAll()))));
    }

    @Operation(summary = "스페이스 정보 수정", description = "보낸 필드만 수정한다(null은 유지). key 변경은 스페이스 관리자만 가능하다.")
    @PatchMapping("/{id}")
    SpaceResponse update(@NexusUserPrincipal NexusUser me,
                         @Parameter(description = "스페이스 ID") @PathVariable String id,
                         @RequestBody UpdateSpaceRequest request) {
        SpaceKey key = request.key() == null ? null : new SpaceKey(upper(request.key()));
        return SpaceResponse.from(commands.update(me.userId(), new SpaceId(id),
                new SpaceCommandService.UpdateSpace(request.name(), request.desc(), key, request.pinned(),
                        request.openToAll())));
    }

    @Operation(summary = "스페이스 멤버 목록 교체")
    @PutMapping("/{id}/members")
    SpaceResponse setMembers(@NexusUserPrincipal NexusUser me,
                             @Parameter(description = "스페이스 ID") @PathVariable String id,
                             @RequestBody SetMembersRequest request) {
        return SpaceResponse.from(commands.setMembers(me.userId(), new SpaceId(id),
                SpaceDtos.userIds(request.memberIds())));
    }

    @Operation(summary = "스페이스 멤버 역할 변경")
    @PatchMapping("/{id}/members/{userId}")
    SpaceResponse changeMemberRole(@NexusUserPrincipal NexusUser me,
                                   @Parameter(description = "스페이스 ID") @PathVariable String id,
                                   @Parameter(description = "대상 사용자 ID") @PathVariable String userId,
                                   @RequestBody ChangeMemberRoleRequest request) {
        return SpaceResponse.from(commands.changeMemberRole(me.userId(), new SpaceId(id), new UserId(userId),
                request.toRole()));
    }

    @Operation(summary = "스테이지 추가")
    @PostMapping("/{id}/stages")
    @ResponseStatus(HttpStatus.CREATED)
    SpaceResponse addStage(@NexusUserPrincipal NexusUser me,
                           @Parameter(description = "스페이스 ID") @PathVariable String id,
                           @RequestBody AddStageRequest request) {
        return SpaceResponse.from(commands.addStage(me.userId(), new SpaceId(id), request.name(), request.color()));
    }

    @Operation(summary = "스테이지 수정", description = "이름·색상·완료 스테이지 지정·순서 중 보낸 필드만 변경한다.")
    @PatchMapping("/{id}/stages/{stageId}")
    SpaceResponse updateStage(@NexusUserPrincipal NexusUser me,
                              @Parameter(description = "스페이스 ID") @PathVariable String id,
                              @Parameter(description = "스테이지 ID") @PathVariable String stageId,
                              @RequestBody UpdateStageRequest request) {
        return SpaceResponse.from(commands.updateStage(me.userId(), new SpaceId(id), new StageId(stageId),
                new SpaceCommandService.UpdateStage(request.name(), request.color(), request.done(),
                        request.position())));
    }

    @Operation(summary = "스테이지 삭제")
    @DeleteMapping("/{id}/stages/{stageId}")
    SpaceResponse removeStage(@NexusUserPrincipal NexusUser me,
                              @Parameter(description = "스페이스 ID") @PathVariable String id,
                              @Parameter(description = "스테이지 ID") @PathVariable String stageId) {
        return SpaceResponse.from(commands.removeStage(me.userId(), new SpaceId(id), new StageId(stageId)));
    }

    @Operation(summary = "스페이스 보관")
    @PutMapping("/{id}/archive")
    SpaceResponse archive(@NexusUserPrincipal NexusUser me,
                          @Parameter(description = "스페이스 ID") @PathVariable String id) {
        return SpaceResponse.from(commands.archive(me.userId(), new SpaceId(id)));
    }

    @Operation(summary = "스페이스 보관 해제")
    @DeleteMapping("/{id}/archive")
    SpaceResponse unarchive(@NexusUserPrincipal NexusUser me,
                            @Parameter(description = "스페이스 ID") @PathVariable String id) {
        return SpaceResponse.from(commands.unarchive(me.userId(), new SpaceId(id)));
    }

    /// 키는 대문자로 바꿔 받는다 (프론트가 소문자로 보내도 된다).
    private static String upper(String key) {
        return key == null ? null : key.trim().toUpperCase();
    }
}
