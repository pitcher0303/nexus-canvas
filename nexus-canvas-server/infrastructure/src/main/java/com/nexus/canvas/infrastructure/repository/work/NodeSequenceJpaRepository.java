package com.nexus.canvas.infrastructure.repository.work;

import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeSequence;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface NodeSequenceJpaRepository extends JpaRepository<NodeSequence, SpaceId> {

    /// 행을 잠그고(SELECT … FOR UPDATE) 읽는다. 트랜잭션 안에서 불러야 한다.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from NodeSequence s where s.spaceId.value = :spaceId")
    Optional<NodeSequence> findForUpdate(@Param("spaceId") String spaceId);
}
