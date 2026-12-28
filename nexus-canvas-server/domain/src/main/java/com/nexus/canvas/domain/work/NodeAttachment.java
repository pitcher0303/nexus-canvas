package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.data.domain.AbstractAggregateRoot;

/// 노드에 직접 올린 파일 (애그리거트 루트). 개수에 상한이 없으므로 Node 밖에 둔다 (1.1).
/// 대화에서 온 파일은 저장하지 않고 조회 때 messaging 색인으로 만들어 합친다 ([NodeFileHidden] 참고).
///
/// - 같은 파일은 한 노드에 한 번만 붙는다 ((nodeId, fileId) 유일).
/// - 붙이고 뗄 때 [NodeEvent]를 기록한다 (노드 활동 기록). 저장·삭제할 때 Spring Data가 발행한다.
/// - 스페이스 멤버인지, 보관된 스페이스인지는 서비스가 확인한다. 뗄 수 있는 사람은 [#detach]가 확인한다.
@Entity
@Table(name = "node_attachments",
        uniqueConstraints = @UniqueConstraint(columnNames = {"node_id", "file_id"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NodeAttachment extends AbstractAggregateRoot<NodeAttachment> {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private NodeAttachmentId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "node_id", nullable = false))
    private NodeId nodeId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "file_id", nullable = false))
    private FileId fileId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "uploader_id", nullable = false))
    private UserId uploaderId;

    @Column(name = "created_at", nullable = false)
    private Instant at;

    /// 파일을 노드에 붙인다. spaceId와 fileName은 이벤트에만 쓰고 저장하지 않는다.
    public static NodeAttachment attach(NodeId nodeId, SpaceId spaceId, FileId fileId, String fileName,
                                        UserId uploader, Instant at) {
        NodeAttachment attachment = new NodeAttachment();
        attachment.id = NodeAttachmentId.generate();
        attachment.nodeId = Guard.required(nodeId, "노드가 필요합니다");
        attachment.fileId = Guard.required(fileId, "파일이 필요합니다");
        attachment.uploaderId = Guard.required(uploader, "올린 사람이 필요합니다");
        attachment.at = Guard.required(at, "시각이 필요합니다");
        attachment.registerEvent(new NodeEvent.FileAttached(nodeId, spaceId, fileId, fileName, uploader, at));
        return attachment;
    }

    /// 첨부를 뗀다. 올린 사람이나 관리자(스페이스 MANAGER·전역 ADMIN, privileged)만 뗄 수 있다 (403).
    /// 이 객체를 지우는 것(저장소 delete)은 서비스가 한다. 지울 때 이벤트가 발행된다.
    public void detach(SpaceId spaceId, String fileName, UserId actor, boolean privileged, Instant at) {
        Guard.required(actor, "실행한 사용자가 필요합니다");
        if (!uploaderId.equals(actor) && !privileged) {
            throw new DomainException.Forbidden("올린 사람 또는 관리자만 첨부를 뗄 수 있습니다");
        }
        registerEvent(new NodeEvent.FileDetached(nodeId, spaceId, fileId, fileName, actor, at));
    }
}
