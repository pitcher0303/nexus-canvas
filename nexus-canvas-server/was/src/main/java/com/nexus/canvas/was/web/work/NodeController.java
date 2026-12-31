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
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class NodeController {
    private final NodeCommandService commands;
    private final NodeQueryService queries;

    @GetMapping("/spaces/{spaceId}/nodes")
    List<NodeResponse> nodes(@NexusUserPrincipal NexusUser me, @PathVariable String spaceId) {
        return NodeResponse.from(queries.nodes(me.userId(), new SpaceId(spaceId)));
    }

    @GetMapping("/spaces/{spaceId}/nodes/deleted")
    List<NodeResponse> deletedNodes(@NexusUserPrincipal NexusUser me, @PathVariable String spaceId) {
        return NodeResponse.from(queries.deletedNodes(me.userId(), new SpaceId(spaceId)));
    }

    @GetMapping("/spaces/{spaceId}/file-counts")
    List<FileCountResponse> fileCounts(@NexusUserPrincipal NexusUser me,
                                       @PathVariable String spaceId) {
        return queries.fileCounts(me.userId(), new SpaceId(spaceId)).stream().map(FileCountResponse::from).toList();
    }

    @PostMapping("/spaces/{spaceId}/nodes")
    @ResponseStatus(HttpStatus.CREATED)
    NodeChangesResponse create(@NexusUserPrincipal NexusUser me, @PathVariable String spaceId,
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

    @GetMapping("/nodes/{id}")
    NodeResponse node(@NexusUserPrincipal NexusUser me, @PathVariable String id) {
        return NodeResponse.from(queries.node(me.userId(), new NodeId(id)));
    }

    @PatchMapping("/nodes/{id}")
    NodeChangesResponse update(@NexusUserPrincipal NexusUser me, @PathVariable String id,
                               @RequestBody UpdateNodeRequest request) {
        return NodeChangesResponse.from(commands.update(me.userId(), new NodeId(id), new UpdateNode(
                request.title(), request.desc(),
                request.assigneeId() == null || request.assigneeId().isBlank() ? null : new UserId(request.assigneeId()),
                request.assigneeId() != null && request.assigneeId().isBlank(),
                NodeDtos.priority(request.priority()),
                request.stageId() == null ? null : new StageId(request.stageId()))));
    }

    @PutMapping("/nodes/{id}/period")
    NodeChangesResponse changePeriod(@NexusUserPrincipal NexusUser me, @PathVariable String id,
                                     @RequestBody PeriodRequest request) {
        return NodeChangesResponse.from(commands.changePeriod(me.userId(), new NodeId(id), request.start(),
                request.due(), Boolean.TRUE.equals(request.withChildren())));
    }

    @PostMapping("/nodes/{id}/move")
    NodeChangesResponse move(@NexusUserPrincipal NexusUser me, @PathVariable String id,
                             @RequestBody MoveRequest request) {
        if (Boolean.TRUE.equals(request.inside())) {
            return NodeChangesResponse.from(commands.moveInto(me.userId(), new NodeId(id),
                    new NodeId(request.targetId())));
        }
        return NodeChangesResponse.from(commands.move(me.userId(), new NodeId(id),
                new NodeId(request.targetId()), !Boolean.FALSE.equals(request.after())));
    }

    @PostMapping("/nodes/{id}/wrap")
    @ResponseStatus(HttpStatus.CREATED)
    NodeChangesResponse wrap(@NexusUserPrincipal NexusUser me, @PathVariable String id,
                             @RequestBody WrapRequest request) {
        return NodeChangesResponse.from(commands.wrap(me.userId(), new NodeId(id), request.title(),
                request.assigneeId() == null || request.assigneeId().isBlank() ? null : new UserId(request.assigneeId()),
                request.desc()));
    }

    @DeleteMapping("/nodes/{id}")
    NodeChangesResponse delete(@NexusUserPrincipal NexusUser me, @PathVariable String id) {
        return NodeChangesResponse.from(commands.delete(me.userId(), new NodeId(id)));
    }

    @PostMapping("/nodes/{id}/restore")
    NodeChangesResponse restore(@NexusUserPrincipal NexusUser me, @PathVariable String id) {
        return NodeChangesResponse.from(commands.restore(me.userId(), new NodeId(id)));
    }

    @GetMapping("/nodes/{id}/activities")
    List<ActivityResponse> activities(@NexusUserPrincipal NexusUser me, @PathVariable String id) {
        return queries.activities(me.userId(), new NodeId(id)).stream().map(ActivityResponse::from).toList();
    }

    @PostMapping("/nodes/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    ActivityResponse comment(@NexusUserPrincipal NexusUser me, @PathVariable String id,
                             @RequestBody CommentRequest request) {
        return ActivityResponse.from(commands.comment(me.userId(), new NodeId(id), request.text()));
    }

    @GetMapping("/nodes/{id}/files")
    List<NodeFileResponse> files(@NexusUserPrincipal NexusUser me, @PathVariable String id) {
        return queries.files(me.userId(), new NodeId(id)).stream().map(NodeFileResponse::from).toList();
    }
}
