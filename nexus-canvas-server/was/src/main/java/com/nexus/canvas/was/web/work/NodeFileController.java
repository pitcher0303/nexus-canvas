package com.nexus.canvas.was.web.work;

import com.nexus.canvas.application.work.NodeFileService;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.was.security.AuthenticatedUser;
import com.nexus.canvas.was.web.work.NodeDtos.NodeFileResponse;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/// 노드 첨부 쓰기 API (목록 조회는 `NodeController`의 `GET /api/nodes/:id/files`).
@RestController
@RequestMapping("/api/nodes")
@RequiredArgsConstructor
public class NodeFileController {
    private final NodeFileService nodeFiles;

    /// 먼저 `POST /api/files`로 올린 내 파일을 노드에 붙인다.
    public record AttachRequest(List<String> fileIds) {
    }

    @PostMapping("/{id}/files")
    @ResponseStatus(HttpStatus.CREATED)
    List<NodeFileResponse> attach(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                                  @RequestBody AttachRequest request) {
        List<FileId> fileIds = request.fileIds() == null ? List.of()
                : request.fileIds().stream().map(FileId::new).toList();
        return nodeFiles.attach(me.userId(), new NodeId(id), fileIds).stream().map(NodeFileResponse::from).toList();
    }

    /// `messageId`가 없으면 직접 올린 첨부를 떼고, 있으면 그 메시지의 대화 파일을 이 노드 목록에서만 뺀다.
    @DeleteMapping("/{id}/files/{fileId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void detach(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable String id,
                @PathVariable String fileId, @RequestParam(required = false) String messageId) {
        nodeFiles.detach(me.userId(), new NodeId(id), new FileId(fileId),
                messageId == null || messageId.isBlank() ? null : new MessageId(messageId));
    }
}
