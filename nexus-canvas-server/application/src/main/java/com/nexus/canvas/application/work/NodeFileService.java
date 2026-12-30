package com.nexus.canvas.application.work;

import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.application.work.query.NodeDetailQueryRepository;
import com.nexus.canvas.application.work.query.NodeFileView;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.file.StoredFile;
import com.nexus.canvas.domain.file.StoredFileRepository;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeAttachment;
import com.nexus.canvas.domain.work.NodeAttachmentRepository;
import com.nexus.canvas.domain.work.NodeFileHidden;
import com.nexus.canvas.domain.work.NodeFileHiddenRepository;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 노드 첨부 유스케이스: 올린 파일을 노드에 붙이고, 떼거나(직접 올린 것) 이 노드 목록에서만 뺀다(대화에서 온 것).
/// 목록 조회는 `NodeQueryService.files`다. 활동 기록은 첨부 이벤트를 받는 `NodeActivityListener`가 남긴다.
///
/// - 쓰기는 스페이스 멤버만 (아니면 403), 보관된 스페이스는 쓸 수 없다 (400).
/// - 붙이는 파일은 **내가 올린 것**만이다 (남의 파일을 붙여 내용을 열어 보는 것을 막는다).
/// - 떼기·빼기는 파일을 올린 사람, 스페이스 `MANAGER`, 전역 관리자만 (아니면 403).
@Service
@Transactional
@RequiredArgsConstructor
public class NodeFileService {
    private final NodeRepository nodes;
    private final NodeAttachmentRepository attachments;
    private final NodeFileHiddenRepository hiddenFiles;
    private final StoredFileRepository files;
    private final NodeDetailQueryRepository detailQuery;
    private final SpaceAccess access;
    private final Clock clock;

    /// 파일을 노드에 붙인다. 이미 붙은 파일은 건너뛴다. 요청한 파일의 노드 첨부 줄을 돌려준다.
    public List<NodeFileView> attach(UserId actor, NodeId nodeId, List<FileId> fileIds) {
        Guard.check(fileIds != null && !fileIds.isEmpty(), "붙일 파일이 필요합니다");
        Node node = load(nodeId);
        Space space = writableSpace(node, actor);
        List<StoredFile> found = files.findAllByIds(fileIds);
        Guard.check(found.size() == fileIds.stream().distinct().count(), "없는 파일이 있습니다");
        Guard.check(found.stream().allMatch(file -> file.getUploaderId().equals(actor)),
                "내가 올린 파일만 붙일 수 있습니다");
        Instant now = clock.instant();
        for (StoredFile file : found) {
            if (attachments.findByNodeAndFile(nodeId, file.getId()).isEmpty()) {
                attachments.save(NodeAttachment.attach(nodeId, space.getId(), file.getId(), file.getName(),
                        actor, now));
            }
        }
        Set<FileId> requested = new HashSet<>(fileIds);
        return detailQuery.findFiles(nodeId, actor).stream()
                .filter(view -> view.source() == NodeFileView.Source.NODE && requested.contains(view.file().id()))
                .toList();
    }

    /// 직접 올린 파일을 뗀다 (`messageId`가 없을 때), 또는 대화에서 온 파일을 이 노드 목록에서만 뺀다
    /// (`messageId`가 있을 때. 메시지에는 남는다). 이미 뺐으면 아무것도 하지 않는다.
    public void detach(UserId actor, NodeId nodeId, FileId fileId, MessageId messageId) {
        Node node = load(nodeId);
        Space space = writableSpace(node, actor);
        boolean privileged = space.isManager(actor) || access.isAdmin(actor);
        StoredFile file = files.findById(fileId)
                .orElseThrow(() -> new DomainException.NotFound("파일을 찾을 수 없습니다"));
        Instant now = clock.instant();
        if (messageId == null) {
            NodeAttachment attachment = attachments.findByNodeAndFile(nodeId, fileId)
                    .orElseThrow(() -> new DomainException.NotFound("이 노드에 붙은 파일이 아닙니다"));
            attachment.detach(space.getId(), file.getName(), actor, privileged, now);
            attachments.delete(attachment);
            return;
        }
        if (hiddenFiles.exists(nodeId, messageId, fileId)) {
            return;
        }
        requireChatFile(nodeId, fileId, messageId, actor);
        if (!privileged && !file.getUploaderId().equals(actor)) {
            throw new DomainException.Forbidden("올린 사람 또는 관리자만 파일을 뺄 수 있습니다");
        }
        hiddenFiles.save(NodeFileHidden.hide(nodeId, space.getId(), messageId, fileId, file.getName(),
                actor, now));
    }

    /// 이 노드의 첨부 목록에 (내가 볼 수 있는) 그 메시지의 파일이 있어야 뺄 수 있다 (없으면 404).
    private void requireChatFile(NodeId nodeId, FileId fileId, MessageId messageId, UserId actor) {
        boolean listed = detailQuery.findFiles(nodeId, actor).stream().anyMatch(view ->
                view.source() == NodeFileView.Source.CHAT && view.file().id().equals(fileId)
                        && messageId.equals(view.messageId()));
        if (!listed) {
            throw new DomainException.NotFound("이 노드 목록에 없는 대화 파일입니다");
        }
    }

    private Node load(NodeId id) {
        return nodes.findById(id).filter(node -> !node.isDeleted())
                .orElseThrow(() -> new DomainException.NotFound("노드를 찾을 수 없습니다"));
    }

    private Space writableSpace(Node node, UserId actor) {
        Space space = access.requireMember(node.getSpaceId(), actor);
        Guard.check(!space.isArchived(), "보관된 스페이스는 바꿀 수 없습니다");
        return space;
    }
}
