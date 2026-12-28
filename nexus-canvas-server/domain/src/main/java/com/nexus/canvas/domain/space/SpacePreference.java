package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 스페이스에 대한 한 사람의 개인 설정 (애그리거트 루트). 지금은 즐겨찾기(pinned)뿐이다.
 * 사람마다 따로이고 자주 바뀌므로 Space 밖에 둔다 (Space의 버전 충돌을 피한다).
 * 행이 없으면 설정이 없는 것(즐겨찾기 아님)이다.
 * 멤버만 즐겨찾기할 수 있다는 규칙은 Space를 아는 애플리케이션 서비스가 확인한다.
 */
@Entity
@Table(name = "space_preferences",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "space_id"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SpacePreference {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private SpacePreferenceId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "user_id", nullable = false))
    private UserId userId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "space_id", nullable = false))
    private SpaceId spaceId;

    @Column(nullable = false)
    private boolean pinned;

    public static SpacePreference of(UserId userId, SpaceId spaceId) {
        SpacePreference preference = new SpacePreference();
        preference.id = SpacePreferenceId.generate();
        preference.userId = Guard.required(userId, "사용자가 필요합니다");
        preference.spaceId = Guard.required(spaceId, "스페이스가 필요합니다");
        return preference;
    }

    public void changePinned(boolean pinned) {
        this.pinned = pinned;
    }
}
