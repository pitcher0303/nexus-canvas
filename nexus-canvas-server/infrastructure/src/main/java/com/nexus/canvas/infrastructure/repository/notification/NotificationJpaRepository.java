package com.nexus.canvas.infrastructure.repository.notification;

import com.nexus.canvas.domain.notification.Notification;
import com.nexus.canvas.domain.notification.NotificationId;
import com.nexus.canvas.domain.notification.NotificationTarget;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface NotificationJpaRepository extends JpaRepository<Notification, NotificationId> {

    @Query("select count(n) > 0 from Notification n where n.recipientId.value = :recipientId and n.dedupKey = :dedupKey")
    boolean existsByRecipientAndDedupKey(@Param("recipientId") String recipientId, @Param("dedupKey") String dedupKey);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Notification n set n.read = true where n.recipientId.value = :recipientId and n.read = false")
    int markAllRead(@Param("recipientId") String recipientId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Notification n set n.read = true where n.recipientId.value = :recipientId and n.read = false"
            + " and n.target.kind = :kind and n.target.id = :targetId")
    int markReadByTarget(@Param("recipientId") String recipientId, @Param("kind") NotificationTarget.Kind kind,
                         @Param("targetId") String targetId);

    @Query("select count(n) from Notification n where n.recipientId.value = :recipientId and n.read = false")
    long countUnread(@Param("recipientId") String recipientId);

    @Query("select n from Notification n where n.recipientId.value = :recipientId order by n.at desc, n.id.value desc")
    List<Notification> findRecent(@Param("recipientId") String recipientId, Pageable pageable);
}
