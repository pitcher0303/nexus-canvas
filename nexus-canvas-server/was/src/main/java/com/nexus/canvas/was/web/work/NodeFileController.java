package com.nexus.canvas.was.web.work;

import com.nexus.canvas.application.work.NodeFileService;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import com.nexus.canvas.was.web.work.NodeDtos.NodeFileResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/// 노드 첨부 쓰기 API (목록 조회는 `NodeController`의 `GET /api/nodes/:id/files`).
@Tag(name = "Node")
@RestController
@RequestMapping("/api/nodes")
@RequiredArgsConstructor
public class NodeFileController {
    private final NodeFileService nodeFiles;

    /// 먼저 `POST /api/files`로 올린 내 파일을 노드에 붙인다.
    @Schema(description = "노드 파일 첨부 요청")
    public record AttachRequest(
            @Schema(description = "첨부할 파일 ID 목록 (미리 업로드한 내 파일)") List<String> fileIds
    ) {
    }

    @Operation(summary = "노드에 파일 첨부", description = "POST /api/files로 업로드한 내 파일을 노드에 연결한다.")
    @PostMapping("/{id}/files")
    @ResponseStatus(HttpStatus.CREATED)
    List<NodeFileResponse> attach(@NexusUserPrincipal NexusUser me,
                                  @Parameter(description = "노드 ID") @PathVariable String id,
                                  @RequestBody AttachRequest request) {
        List<FileId> fileIds = request.fileIds() == null ? List.of()
                : request.fileIds().stream().map(FileId::new).toList();
        return nodeFiles.attach(me.userId(), new NodeId(id), fileIds).stream().map(NodeFileResponse::from).toList();
    }

    /// `messageId`가 없으면 직접 올린 첨부를 떼고, 있으면 그 메시지의 대화 파일을 이 노드 목록에서만 뺀다.
    @Operation(summary = "노드에서 파일 분리", description = "messageId가 없으면 직접 첨부를 제거하고, 있으면 해당 메시지의 파일을 이 노드 목록에서만 제외한다.")
    @DeleteMapping("/{id}/files/{fileId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void detach(@NexusUserPrincipal NexusUser me,
                @Parameter(description = "노드 ID") @PathVariable String id,
                @Parameter(description = "파일 ID") @PathVariable String fileId,
                @Parameter(description = "대화에서 온 파일인 경우 메시지 ID") @RequestParam(required = false) String messageId) {
        nodeFiles.detach(me.userId(), new NodeId(id), new FileId(fileId),
                messageId == null || messageId.isBlank() ? null : new MessageId(messageId));
    }
}
