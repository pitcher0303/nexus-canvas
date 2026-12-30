package com.nexus.canvas.infrastructure.repository.work;

import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeSequence;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;

interface NodeSequenceJpaRepository extends JpaRepository<NodeSequence, SpaceId> {

    /// 행을 잠그고(SELECT … FOR UPDATE) 읽는다. 트랜잭션 안에서 불러야 한다.
    /// 앞 요청이 끝나길 최대 5초 기다리고, 넘기면 잠금 실패(`PessimisticLockingFailureException`)로 끝난다
    /// (`ApiExceptionHandler`가 409로 바꾼다). 실제 적용은 DB 방언에 따른다.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "5000"))
    @Query("select s from NodeSequence s where s.spaceId.value = :spaceId")
    Optional<NodeSequence> findForUpdate(@Param("spaceId") String spaceId);
}
