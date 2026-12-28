package com.nexus.canvas.infrastructure.repository.notification;

import com.nexus.canvas.domain.notification.NotificationPreference;
import com.nexus.canvas.domain.notification.NotificationPreferenceId;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface NotificationPreferenceJpaRepository extends JpaRepository<NotificationPreference, NotificationPreferenceId> {

    @Query("select p from NotificationPreference p where p.userId.value = :userId")
    Optional<NotificationPreference> findByUser(@Param("userId") String userId);

    @Query("select p from NotificationPreference p where p.userId.value in :userIds")
    List<NotificationPreference> findAllByUsers(@Param("userIds") Collection<String> userIds);
}
