package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 노드 활동 (애그리거트 루트). 노드의 시스템 기록과 댓글이다. 추가만 하고 고치지 않는다.
///
/// - 시스템 기록(SYSTEM)은 [NodeEvent]를 받는 리스너가 문장으로 만들어 남긴다. 문장은 남기는 때의
///   이름으로 저장하므로 스테이지·사용자 이름이 나중에 바뀌어도 기록은 그대로다.
/// - 댓글(COMMENT)은 사용자가 직접 남긴다 (이벤트 없이 [#comment]).
/// - 화면의 "대화" 항목(메시지 언급·연결)은 저장하지 않고 조회 때 messaging 색인으로 만들어 합친다.
@Entity
@Table(name = "node_activities")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NodeActivity {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private NodeActivityId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "node_id", nullable = false))
    private NodeId nodeId;

    /// 한 사람. null = 시스템이 남긴 기록
    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "actor_id"))
    private UserId actorId;

    @Column(name = "created_at", nullable = false)
    private Instant at;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ActivityKind kind;

    @Column(columnDefinition = "text", nullable = false)
    private String text;

    /// 시스템 기록. actor가 null이면 시스템이 남긴 것이다.
    public static NodeActivity system(NodeId nodeId, UserId actor, Instant at, String text) {
        return of(nodeId, actor, at, ActivityKind.SYSTEM, text);
    }

    /// 댓글.
    public static NodeActivity comment(NodeId nodeId, UserId author, Instant at, String text) {
        Guard.required(author, "댓글을 쓴 사람이 필요합니다");
        return of(nodeId, author, at, ActivityKind.COMMENT, text);
    }

    public boolean isBySystem() {
        return actorId == null;
    }

    private static NodeActivity of(NodeId nodeId, UserId actor, Instant at, ActivityKind kind, String text) {
        NodeActivity activity = new NodeActivity();
        activity.id = NodeActivityId.generate();
        activity.nodeId = Guard.required(nodeId, "노드가 필요합니다");
        activity.actorId = actor;
        activity.at = Guard.required(at, "시각이 필요합니다");
        activity.kind = kind;
        activity.text = Guard.text(text, "내용이 필요합니다");
        return activity;
    }
}
