package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.space.SpaceId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 스페이스별 노드 번호 카운터. 동시에 만들어도 번호가 겹치지 않도록
 * 저장소가 행을 잠그고(SELECT … FOR UPDATE) 읽어 온다.
 * 이 행은 같은 스페이스의 노드 트리 쓰기를 줄 세우는 잠금으로도 쓴다.
 */
@Entity
@Table(name = "node_sequences")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NodeSequence {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "space_id"))
    private SpaceId spaceId;

    @Column(nullable = false)
    private int lastNumber;

    public static NodeSequence startFor(SpaceId spaceId) {
        NodeSequence sequence = new NodeSequence();
        sequence.spaceId = Guard.required(spaceId, "스페이스가 필요합니다");
        sequence.lastNumber = 0;
        return sequence;
    }

    /** 다음 번호를 받는다 (1부터). */
    public int next() {
        lastNumber += 1;
        return lastNumber;
    }
}
