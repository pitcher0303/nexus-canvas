package com.nexus.canvas.domain.focus;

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

/// 포커스에 연결한 노드 한 줄. Focus 안의 엔티티다.
/// 노드는 ID로만 참조하므로 노드가 삭제돼도 연결을 지우지 않는다 ("삭제된 노드"로 보인다).
@Entity
@Table(name = "focus_nodes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FocusNode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "node_id", nullable = false))
    private NodeId nodeId;

    FocusNode(NodeId nodeId) {
        this.nodeId = Guard.required(nodeId, "노드가 필요합니다");
    }
}
