package com.nexus.canvas.domain.identity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 사용자 태그 한 줄. User 안의 엔티티이고 순서는 User가 정한다.
 * 값을 다듬고 개수를 지키는 규칙은 UserTags 값 객체가 맡는다.
 */
@Entity
@Table(name = "user_tags")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserTag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tag", nullable = false, length = UserTags.MAX_LENGTH)
    private String value;

    UserTag(String value) {
        this.value = value;
    }
}
