package com.nexus.canvas.infrastructure.repository.space;

import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceId;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface SpaceJpaRepository extends JpaRepository<Space, SpaceId> {

    /// 지금 키 또는 예전 키로 찾는다.
    @Query("select distinct s from Space s left join s.keyHistory h "
            + "where s.key.value = :key or h.oldKey.value = :key")
    Optional<Space> findByKeyOrHistory(@Param("key") String key);

    @Query("select distinct s from Space s join s.members m where m.userId.value = :userId")
    List<Space> findAllByMember(@Param("userId") String userId);

    List<Space> findAllByOpenToAllTrue();

    /// 어떤 스페이스라도 이 키를 지금 쓰거나 예전에 썼는가 (새 스페이스 생성용).
    @Query("select count(s) > 0 from Space s left join s.keyHistory h "
            + "where s.key.value = :key or h.oldKey.value = :key")
    boolean existsKeyUsed(@Param("key") String key);

    /// 자기(self)가 아닌 다른 스페이스가 이 키를 지금 쓰거나 예전에 썼는가.
    @Query("select count(s) > 0 from Space s left join s.keyHistory h "
            + "where s.id.value <> :self and (s.key.value = :key or h.oldKey.value = :key)")
    boolean existsKeyUsedByOther(@Param("key") String key, @Param("self") String self);
}
