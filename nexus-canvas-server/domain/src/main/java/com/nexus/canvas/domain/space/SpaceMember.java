package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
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
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 스페이스 멤버. Space 안의 엔티티이고, 사용자는 ID로만 가리킨다.
/// 같은 사용자가 두 번 들어가지 않게 하는 것과 관리자가 한 명 이상 남게 하는 것은 Space가 맡는다.
@Entity
@Table(name = "space_members")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SpaceMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "user_id", nullable = false))
    private UserId userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SpaceRole role;

    SpaceMember(UserId userId, SpaceRole role) {
        this.userId = Guard.required(userId, "멤버 ID가 필요합니다");
        this.role = Guard.required(role, "스페이스 역할이 필요합니다");
    }

    public boolean isManager() {
        return role == SpaceRole.MANAGER;
    }

    void changeRole(SpaceRole role) {
        this.role = Guard.required(role, "스페이스 역할이 필요합니다");
    }
}
