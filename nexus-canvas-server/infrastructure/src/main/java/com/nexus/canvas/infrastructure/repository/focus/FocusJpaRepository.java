package com.nexus.canvas.infrastructure.repository.focus;

import com.nexus.canvas.domain.focus.Focus;
import com.nexus.canvas.domain.focus.FocusId;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface FocusJpaRepository extends JpaRepository<Focus, FocusId> {

    @Query("select f from Focus f where f.ownerId.value = :ownerId order by f.period.date, f.id.value")
    List<Focus> findAllByOwner(@Param("ownerId") String ownerId);

    @Query("select f from Focus f where f.ownerId.value = :ownerId and f.done = false and f.period.date = :date")
    List<Focus> findOpenByOwnerAndDate(@Param("ownerId") String ownerId, @Param("date") LocalDate date);

    @Query("select f from Focus f where f.ownerId.value = :ownerId and f.done = false "
            + "and coalesce(f.period.end, f.period.date) < :today")
    List<Focus> findOverdueByOwner(@Param("ownerId") String ownerId, @Param("today") LocalDate today);
}
