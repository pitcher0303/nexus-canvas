package com.nexus.canvas.infrastructure.repository.space;

import com.nexus.canvas.domain.space.SpacePreference;
import com.nexus.canvas.domain.space.SpacePreferenceId;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface SpacePreferenceJpaRepository extends JpaRepository<SpacePreference, SpacePreferenceId> {

    @Query("select p from SpacePreference p where p.userId.value = :userId and p.spaceId.value = :spaceId")
    Optional<SpacePreference> findByUserAndSpace(@Param("userId") String userId, @Param("spaceId") String spaceId);

    @Query("select p from SpacePreference p where p.userId.value = :userId")
    List<SpacePreference> findAllByUser(@Param("userId") String userId);

    @Query("select p from SpacePreference p where p.spaceId.value = :spaceId and p.pinned = true")
    List<SpacePreference> findPinnedBySpace(@Param("spaceId") String spaceId);
}
