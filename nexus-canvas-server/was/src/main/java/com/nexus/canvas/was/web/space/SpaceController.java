package com.nexus.canvas.was.web.space;

import com.nexus.canvas.application.space.SpaceCommandService;
import com.nexus.canvas.application.space.SpaceQueryService;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.space.StageId;
import com.nexus.canvas.was.security.AuthenticatedUser;
import com.nexus.canvas.was.web.space.SpaceDtos.AddStageRequest;
import com.nexus.canvas.was.web.space.SpaceDtos.ChangeMemberRoleRequest;
import com.nexus.canvas.was.web.space.SpaceDtos.CreateSpaceRequest;
import com.nexus.canvas.was.web.space.SpaceDtos.SetMembersRequest;
import com.nexus.canvas.was.web.space.SpaceDtos.SpaceResponse;
import com.nexus.canvas.was.web.space.SpaceDtos.UpdateSpaceRequest;
import com.nexus.canvas.was.web.space.SpaceDtos.UpdateStageRequest;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
@RestController
@RequestMapping("/api/spaces")
@RequiredArgsConstructor
public class SpaceController {
    private final SpaceCommandService commands;
    private final SpaceQueryService queries;

    @GetMapping
    List<SpaceResponse> mySpaces(@AuthenticationPrincipal AuthenticatedUser me) {
        return queries.mySpaces(me.userId()).stream().map(SpaceResponse::from).toList();
    }

    @GetMapping("/{id}")
    SpaceResponse space(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id) {
        return SpaceResponse.from(queries.space(me.userId(), new SpaceId(id)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    SpaceResponse create(@AuthenticationPrincipal AuthenticatedUser me, @RequestBody CreateSpaceRequest request) {
        return SpaceResponse.from(commands.create(me.userId(), new SpaceCommandService.CreateSpace(
                new SpaceKey(upper(request.key())), request.name(), request.desc(),
                SpaceDtos.userIds(request.memberIds()))));
    }

    @PatchMapping("/{id}")
    SpaceResponse update(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                         @RequestBody UpdateSpaceRequest request) {
        SpaceKey key = request.key() == null ? null : new SpaceKey(upper(request.key()));
        return SpaceResponse.from(commands.update(me.userId(), new SpaceId(id),
                new SpaceCommandService.UpdateSpace(request.name(), request.desc(), key, request.pinned())));
    }

    @PutMapping("/{id}/members")
    SpaceResponse setMembers(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                             @RequestBody SetMembersRequest request) {
        return SpaceResponse.from(commands.setMembers(me.userId(), new SpaceId(id),
                SpaceDtos.userIds(request.memberIds())));
    }

    @PatchMapping("/{id}/members/{userId}")
    SpaceResponse changeMemberRole(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                                   @PathVariable String userId, @RequestBody ChangeMemberRoleRequest request) {
        return SpaceResponse.from(commands.changeMemberRole(me.userId(), new SpaceId(id), new UserId(userId),
                request.toRole()));
    }

    @PostMapping("/{id}/stages")
    @ResponseStatus(HttpStatus.CREATED)
    SpaceResponse addStage(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                           @RequestBody AddStageRequest request) {
        return SpaceResponse.from(commands.addStage(me.userId(), new SpaceId(id), request.name(), request.color()));
    }

    @PatchMapping("/{id}/stages/{stageId}")
    SpaceResponse updateStage(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                              @PathVariable String stageId, @RequestBody UpdateStageRequest request) {
        return SpaceResponse.from(commands.updateStage(me.userId(), new SpaceId(id), new StageId(stageId),
                new SpaceCommandService.UpdateStage(request.name(), request.color(), request.done(),
                        request.position())));
    }

    @DeleteMapping("/{id}/stages/{stageId}")
    SpaceResponse removeStage(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                              @PathVariable String stageId) {
        return SpaceResponse.from(commands.removeStage(me.userId(), new SpaceId(id), new StageId(stageId)));
    }

    @PutMapping("/{id}/archive")
    SpaceResponse archive(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id) {
        return SpaceResponse.from(commands.archive(me.userId(), new SpaceId(id)));
    }

    @DeleteMapping("/{id}/archive")
    SpaceResponse unarchive(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id) {
        return SpaceResponse.from(commands.unarchive(me.userId(), new SpaceId(id)));
    }

    /// 키는 대문자로 바꿔 받는다 (프론트가 소문자로 보내도 된다).
    private static String upper(String key) {
        return key == null ? null : key.trim().toUpperCase();
    }
}
