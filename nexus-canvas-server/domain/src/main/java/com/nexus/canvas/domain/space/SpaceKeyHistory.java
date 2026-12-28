package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Guard;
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

/**
 * 스페이스가 예전에 쓰던 키 한 줄. 예전 표시 키(OLD-104)로 들어오는 주소·검색을
 * 새 노드로 넘기는 데 쓴다. Space 안의 엔티티다.
 */
@Entity
@Table(name = "space_key_history")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SpaceKeyHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "old_key", nullable = false))
    private SpaceKey oldKey;

    SpaceKeyHistory(SpaceKey oldKey) {
        this.oldKey = Guard.required(oldKey, "예전 키가 필요합니다");
    }
}
