package com.nexus.canvas.infrastructure.query.space;

import com.nexus.canvas.application.space.query.SpaceQueryRepository;
import com.nexus.canvas.application.space.query.SpaceView;
import com.nexus.canvas.application.space.query.StageView;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.QSpace;
import com.nexus.canvas.domain.space.QSpaceMember;
import com.nexus.canvas.domain.space.QSpacePreference;
import com.nexus.canvas.domain.space.QStage;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceKey;
import com.querydsl.core.group.GroupBy;
import com.querydsl.core.types.Projections;
import com.querydsl.core.types.dsl.Expressions;
import com.querydsl.core.types.dsl.NumberExpression;
import com.querydsl.jpa.impl.JPAQueryFactory;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@AllArgsConstructor
@Repository
public class SpaceQueryRepositoryImpl implements SpaceQueryRepository {
    private final JPAQueryFactory queryFactory;

    @Override
    public List<SpaceView> findMySpaces(UserId me) {
        QSpace space = QSpace.space;
        QSpaceMember member = QSpaceMember.spaceMember;

        List<SpaceRow> spaces = queryFactory
                .select(Projections.constructor(SpaceRow.class,
                        space.id, space.key, space.name, space.desc, space.archivedAt))
                .from(space)
                .join(space.members, member)
                .where(member.userId.value.eq(me.value()))
                .orderBy(space.name.asc())
                .fetch();
        if (spaces.isEmpty()) {
            return List.of();
        }
        List<String> ids = spaces.stream().map(row -> row.id().value()).toList();
        Map<SpaceId, List<UserId>> members = membersOf(ids);
        Map<SpaceId, List<StageView>> stages = stagesOf(ids);
        Set<String> pinned = pinnedAmong(me, ids);

        return spaces.stream()
                .map(row -> new SpaceView(
                        row.id(), row.key(), row.name(), row.desc(),
                        members.getOrDefault(row.id(), List.of()),
                        stages.getOrDefault(row.id(), List.of()),
                        pinned.contains(row.id().value()),
                        row.archivedAt() != null))
                .toList();
    }

    public record SpaceRow(SpaceId id, SpaceKey key, String name, String desc, Instant archivedAt) {
    }

    private Map<SpaceId, List<UserId>> membersOf(List<String> spaceIds) {
        QSpace space = QSpace.space;
        QSpaceMember member = QSpaceMember.spaceMember;
        return queryFactory.from(space)
                .join(space.members, member)
                .where(space.id.value.in(spaceIds))
                .transform(GroupBy.groupBy(space.id).as(GroupBy.list(member.userId)));
    }

    /// 스테이지는 저장된 순서(position)대로 읽는다.
    private Map<SpaceId, List<StageView>> stagesOf(List<String> spaceIds) {
        QSpace space = QSpace.space;
        QStage stage = QStage.stage;
        NumberExpression<Integer> position = Expressions.numberTemplate(Integer.class, "index({0})", stage);
        return queryFactory.from(space)
                .join(space.stages, stage)
                .where(space.id.value.in(spaceIds))
                .orderBy(space.id.value.asc(), position.asc())
                .transform(GroupBy.groupBy(space.id).as(GroupBy.list(
                        Projections.constructor(StageView.class, stage.id, stage.name, stage.done, stage.color))));
    }

    private Set<String> pinnedAmong(UserId me, List<String> spaceIds) {
        QSpacePreference preference = QSpacePreference.spacePreference;
        return new HashSet<>(queryFactory.select(preference.spaceId.value)
                .from(preference)
                .where(preference.userId.value.eq(me.value()),
                        preference.pinned.isTrue(),
                        preference.spaceId.value.in(spaceIds))
                .fetch());
    }
}
