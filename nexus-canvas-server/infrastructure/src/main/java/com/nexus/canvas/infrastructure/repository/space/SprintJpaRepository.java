package com.nexus.canvas.infrastructure.repository.space;

import com.nexus.canvas.domain.space.Sprint;
import com.nexus.canvas.domain.space.SprintId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface SprintJpaRepository extends JpaRepository<Sprint, SprintId> {

    /// 시작일 순
    @Query("select s from Sprint s where s.spaceId.value = :spaceId order by s.period.start")
    List<Sprint> findAllBySpace(@Param("spaceId") String spaceId);
}
