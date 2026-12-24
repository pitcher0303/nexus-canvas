package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/**
 * 스페이스 멤버. pinned는 사용자별 즐겨찾기 (사이드바·스페이스 목록 위에 고정).
 */
@Embeddable
public record SpaceMember(
        @AttributeOverride(name = "value", column = @Column(name = "user_id", nullable = false))
        UserId userId,
        @Column(name = "pinned", nullable = false) boolean pinned) {

    public SpaceMember {
        Guard.required(userId, "멤버 ID가 필요합니다");
    }

    public SpaceMember withPinned(boolean value) {
        return new SpaceMember(userId, value);
    }
}
