package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.DateRange;
import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 스프린트 (애그리거트 루트). 기간은 시작 ≤ 종료.
 * 삭제할 때 노드를 어떻게 할지(keep / next / backlog)는 work 쪽 도메인 서비스가 정한다.
 */
@Entity
@Table(name = "sprints")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Sprint {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private SprintId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "space_id", nullable = false))
    private SpaceId spaceId;

    @Column(nullable = false)
    private String name;

    @Embedded
    private DateRange period;

    public static Sprint create(SpaceId spaceId, String name, DateRange period) {
        Sprint sprint = new Sprint();
        sprint.id = SprintId.generate();
        sprint.spaceId = Guard.required(spaceId, "스페이스가 필요합니다");
        sprint.name = Guard.text(name, "스프린트 이름이 필요합니다");
        sprint.period = Guard.required(period, "기간이 필요합니다");
        return sprint;
    }

    public void update(String name, DateRange period) {
        this.name = Guard.text(name, "스프린트 이름이 필요합니다");
        this.period = Guard.required(period, "기간이 필요합니다");
    }
}
