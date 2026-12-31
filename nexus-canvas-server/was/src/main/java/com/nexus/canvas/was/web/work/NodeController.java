package com.nexus.canvas.was.web.work;

import com.nexus.canvas.application.work.NodeCommandService;
import com.nexus.canvas.application.work.NodeCommandService.CreateNode;
import com.nexus.canvas.application.work.NodeCommandService.UpdateNode;
import com.nexus.canvas.application.work.NodeQueryService;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.StageId;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import com.nexus.canvas.was.web.work.NodeDtos.ActivityResponse;
import com.nexus.canvas.was.web.work.NodeDtos.CommentRequest;
import com.nexus.canvas.was.web.work.NodeDtos.CreateNodeRequest;
import com.nexus.canvas.was.web.work.NodeDtos.FileCountResponse;
import com.nexus.canvas.was.web.work.NodeDtos.MoveRequest;
import com.nexus.canvas.was.web.work.NodeDtos.NodeChangesResponse;
import com.nexus.canvas.was.web.work.NodeDtos.NodeFileResponse;
import com.nexus.canvas.was.web.work.NodeDtos.NodeResponse;
import com.nexus.canvas.was.web.work.NodeDtos.PeriodRequest;
import com.nexus.canvas.was.web.work.NodeDtos.UpdateNodeRequest;
import com.nexus.canvas.was.web.work.NodeDtos.WrapRequest;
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

/// 노드 API. 쓰기 응답은 이번 요청으로 바뀐 노드 전부(`NodeChangesResponse`)이고, 프론트가 캐시에 그대로 합친다.
@Tag(name = "Node", description = "노드(업무) 조회·생성·수정·이동·삭제·복원·활동·첨부.")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class NodeController {
    private final NodeCommandService commands;
    private final NodeQueryService queries;

    @Operation(summary = "스페이스 노드 목록 조회")
    @GetMapping("/spaces/{spaceId}/nodes")
    List<NodeResponse> nodes(@NexusUserPrincipal NexusUser me,
                             @Parameter(description = "스페이스 ID") @PathVariable String spaceId) {
        return NodeResponse.from(queries.nodes(me.userId(), new SpaceId(spaceId)));
    }

    @Operation(summary = "삭제된 노드 목록 조회", description = "스페이스의 휴지통(소프트 삭제된 노드) 목록을 돌려준다.")
    @GetMapping("/spaces/{spaceId}/nodes/deleted")
    List<NodeResponse> deletedNodes(@NexusUserPrincipal NexusUser me,
                                    @Parameter(description = "스페이스 ID") @PathVariable String spaceId) {
        return NodeResponse.from(queries.deletedNodes(me.userId(), new SpaceId(spaceId)));
    }

    @Operation(summary = "스페이스 노드별 첨부 파일 수 조회")
    @GetMapping("/spaces/{spaceId}/file-counts")
    List<FileCountResponse> fileCounts(@NexusUserPrincipal NexusUser me,
                                       @Parameter(description = "스페이스 ID") @PathVariable String spaceId) {
        return queries.fileCounts(me.userId(), new SpaceId(spaceId)).stream().map(FileCountResponse::from).toList();
    }

    @Operation(summary = "노드 생성", description = "생성 결과와 함께 연쇄로 변경된 노드 전체를 돌려준다.")
    @PostMapping("/spaces/{spaceId}/nodes")
    @ResponseStatus(HttpStatus.CREATED)
    NodeChangesResponse create(@NexusUserPrincipal NexusUser me,
                               @Parameter(description = "스페이스 ID") @PathVariable String spaceId,
                               @RequestBody CreateNodeRequest request) {
        return NodeChangesResponse.from(commands.create(me.userId(), new CreateNode(new SpaceId(spaceId),
                request.parentId() == null ? null : new NodeId(request.parentId()), request.title(), request.desc(),
                request.assigneeId() == null || request.assigneeId().isBlank() ? null : new UserId(request.assigneeId()),
                NodeDtos.priority(request.priority()), request.start(), request.due(),
                request.nearId() == null ? null : new NodeId(request.nearId()),
                !Boolean.FALSE.equals(request.nearAfter()),
                request.originMessageId() == null || request.originMessageId().isBlank()
                        ? null : new MessageId(request.originMessageId()))));
    }

    @Operation(summary = "노드 상세 조회")
    @GetMapping("/nodes/{id}")
    NodeResponse node(@NexusUserPrincipal NexusUser me,
                      @Parameter(description = "노드 ID") @PathVariable String id) {
        return NodeResponse.from(queries.node(me.userId(), new NodeId(id)));
    }

    @Operation(summary = "노드 수정", description = "보낸 필드만 수정한다(null은 유지). 상태 변경 등으로 상위 노드가 연쇄 변경될 수 있다.")
    @PatchMapping("/nodes/{id}")
    NodeChangesResponse update(@NexusUserPrincipal NexusUser me,
                               @Parameter(description = "노드 ID") @PathVariable String id,
                               @RequestBody UpdateNodeRequest request) {
        return NodeChangesResponse.from(commands.update(me.userId(), new NodeId(id), new UpdateNode(
                request.title(), request.desc(),
                request.assigneeId() == null || request.assigneeId().isBlank() ? null : new UserId(request.assigneeId()),
                request.assigneeId() != null && request.assigneeId().isBlank(),
                NodeDtos.priority(request.priority()),
                request.stageId() == null ? null : new StageId(request.stageId()))));
    }

    @Operation(summary = "노드 기간 변경", description = "withChildren=true이면 하위 노드 기간도 함께 이동한다.")
    @PutMapping("/nodes/{id}/period")
    NodeChangesResponse changePeriod(@NexusUserPrincipal NexusUser me,
                                     @Parameter(description = "노드 ID") @PathVariable String id,
                                     @RequestBody PeriodRequest request) {
        return NodeChangesResponse.from(commands.changePeriod(me.userId(), new NodeId(id), request.start(),
                request.due(), Boolean.TRUE.equals(request.withChildren())));
    }

    @Operation(summary = "노드 순서 이동", description = "대상 형제 노드(targetId)의 앞 또는 뒤로 이동한다.")
    @PostMapping("/nodes/{id}/move")
    NodeChangesResponse move(@NexusUserPrincipal NexusUser me,
                             @Parameter(description = "노드 ID") @PathVariable String id,
                             @RequestBody MoveRequest request) {
        if (Boolean.TRUE.equals(request.inside())) {
            return NodeChangesResponse.from(commands.moveInto(me.userId(), new NodeId(id),
                    new NodeId(request.targetId())));
        }
        return NodeChangesResponse.from(commands.move(me.userId(), new NodeId(id),
                new NodeId(request.targetId()), !Boolean.FALSE.equals(request.after())));
    }

    @Operation(summary = "상위 노드로 감싸기", description = "이 노드 위에 새 상위 노드를 만들고 현재 노드를 그 하위로 옮긴다.")
    @PostMapping("/nodes/{id}/wrap")
    @ResponseStatus(HttpStatus.CREATED)
    NodeChangesResponse wrap(@NexusUserPrincipal NexusUser me,
                             @Parameter(description = "노드 ID") @PathVariable String id,
                             @RequestBody WrapRequest request) {
        return NodeChangesResponse.from(commands.wrap(me.userId(), new NodeId(id), request.title(),
                request.assigneeId() == null || request.assigneeId().isBlank() ? null : new UserId(request.assigneeId()),
                request.desc()));
    }

    @Operation(summary = "노드 삭제", description = "노드와 하위 노드를 소프트 삭제한다.")
    @DeleteMapping("/nodes/{id}")
    NodeChangesResponse delete(@NexusUserPrincipal NexusUser me,
                               @Parameter(description = "노드 ID") @PathVariable String id) {
        return NodeChangesResponse.from(commands.delete(me.userId(), new NodeId(id)));
    }

    @Operation(summary = "삭제된 노드 복원")
    @PostMapping("/nodes/{id}/restore")
    NodeChangesResponse restore(@NexusUserPrincipal NexusUser me,
                                @Parameter(description = "노드 ID") @PathVariable String id) {
        return NodeChangesResponse.from(commands.restore(me.userId(), new NodeId(id)));
    }

    @Operation(summary = "노드 활동 내역 조회")
    @GetMapping("/nodes/{id}/activities")
    List<ActivityResponse> activities(@NexusUserPrincipal NexusUser me,
                                      @Parameter(description = "노드 ID") @PathVariable String id) {
        return queries.activities(me.userId(), new NodeId(id)).stream().map(ActivityResponse::from).toList();
    }

    @Operation(summary = "노드 댓글 작성")
    @PostMapping("/nodes/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    ActivityResponse comment(@NexusUserPrincipal NexusUser me,
                             @Parameter(description = "노드 ID") @PathVariable String id,
                             @RequestBody CommentRequest request) {
        return ActivityResponse.from(commands.comment(me.userId(), new NodeId(id), request.text()));
    }

    @Operation(summary = "노드 첨부 파일 목록 조회")
    @GetMapping("/nodes/{id}/files")
    List<NodeFileResponse> files(@NexusUserPrincipal NexusUser me,
                                 @Parameter(description = "노드 ID") @PathVariable String id) {
        return queries.files(me.userId(), new NodeId(id)).stream().map(NodeFileResponse::from).toList();
    }
}
