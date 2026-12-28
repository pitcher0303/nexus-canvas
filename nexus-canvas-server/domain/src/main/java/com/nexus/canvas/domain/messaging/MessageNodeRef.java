package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.work.NodeId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 메시지와 노드의 연결 색인 (읽기 모델). 메시지를 쓰거나 연결을 바꿀 때 본문의 노드 참조,
/// 연결한 노드, 첨부 파일로 다시 만들고 메시지를 지우면 뺀다 (`MessageIndexListener`).
/// 노드 활동의 대화 항목, 노드 첨부의 `source: 'chat'`, 알림이 이 표를 읽는다.
@Entity
@Table(name = "message_node_refs",
        uniqueConstraints = @UniqueConstraint(columnNames = {"message_id", "node_id", "kind"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MessageNodeRef {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "message_id", nullable = false))
    private MessageId messageId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "channel_id", nullable = false))
    private ChannelId channelId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "node_id", nullable = false))
    private NodeId nodeId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NodeRefKind kind;

    public static MessageNodeRef of(MessageId messageId, ChannelId channelId, NodeId nodeId, NodeRefKind kind) {
        MessageNodeRef ref = new MessageNodeRef();
        ref.messageId = Guard.required(messageId, "메시지가 필요합니다");
        ref.channelId = Guard.required(channelId, "대화방이 필요합니다");
        ref.nodeId = Guard.required(nodeId, "노드가 필요합니다");
        ref.kind = Guard.required(kind, "연결 방식이 필요합니다");
        return ref;
    }
}
