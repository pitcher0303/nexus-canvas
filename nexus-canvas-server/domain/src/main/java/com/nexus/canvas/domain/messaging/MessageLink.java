package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.work.NodeId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 메시지를 "기존 노드에 연결"한 한 줄 (#언급과 별개). Message 안의 엔티티다.
@Entity
@Table(name = "message_links")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MessageLink {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "node_id", nullable = false))
    private NodeId nodeId;

    MessageLink(NodeId nodeId) {
        this.nodeId = Guard.required(nodeId, "노드가 필요합니다");
    }
}
