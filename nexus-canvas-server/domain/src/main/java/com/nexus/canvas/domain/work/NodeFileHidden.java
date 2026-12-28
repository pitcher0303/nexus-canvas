package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.MessageId;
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

/// 대화에서 온 파일을 이 노드의 첨부 목록에서만 뺀 기록 (애그리거트 루트). 메시지에는 파일이 남는다.
/// 되돌리는 기능은 두지 않는다. 같은 (노드, 메시지, 파일)은 한 번만 기록한다 (서비스가 중복을 확인한다).
/// 뺄 수 있는 사람(파일을 올린 사람, 스페이스 MANAGER, 전역 ADMIN)은 서비스가 확인한다.
@Entity
@Table(name = "node_file_hidden",
        uniqueConstraints = @UniqueConstraint(columnNames = {"node_id", "message_id", "file_id"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NodeFileHidden extends AbstractAggregateRoot<NodeFileHidden> {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private NodeFileHiddenId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "node_id", nullable = false))
    private NodeId nodeId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "message_id", nullable = false))
    private MessageId messageId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "file_id", nullable = false))
    private FileId fileId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "hidden_by", nullable = false))
    private UserId hiddenBy;

    @Column(name = "created_at", nullable = false)
    private Instant at;

    /// 노드 목록에서 뺀다. spaceId와 fileName은 이벤트에만 쓰고 저장하지 않는다.
    public static NodeFileHidden hide(NodeId nodeId, SpaceId spaceId, MessageId messageId, FileId fileId,
                                      String fileName, UserId actor, Instant at) {
        NodeFileHidden hidden = new NodeFileHidden();
        hidden.id = NodeFileHiddenId.generate();
        hidden.nodeId = Guard.required(nodeId, "노드가 필요합니다");
        hidden.messageId = Guard.required(messageId, "메시지가 필요합니다");
        hidden.fileId = Guard.required(fileId, "파일이 필요합니다");
        hidden.hiddenBy = Guard.required(actor, "실행한 사용자가 필요합니다");
        hidden.at = Guard.required(at, "시각이 필요합니다");
        hidden.registerEvent(new NodeEvent.FileHidden(nodeId, spaceId, fileId, fileName, actor, at));
        return hidden;
    }
}
