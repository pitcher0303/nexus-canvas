package com.nexus.canvas.infrastructure.repository.notification;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.notification.Notification;
import com.nexus.canvas.domain.notification.NotificationId;
import com.nexus.canvas.domain.notification.NotificationRepository;
import com.nexus.canvas.domain.notification.NotificationTarget;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class NotificationRepositoryImpl implements NotificationRepository {
    private final NotificationJpaRepository notificationJpaRepository;

    @Override
    public Notification save(Notification notification) {
        return notificationJpaRepository.save(notification);
    }

    @Override
    public List<Notification> saveAll(List<Notification> notifications) {
        return notificationJpaRepository.saveAll(notifications);
    }

    @Override
    public Optional<Notification> findById(NotificationId id) {
        return notificationJpaRepository.findById(id);
    }

    @Override
    public boolean existsByRecipientAndDedupKey(UserId recipientId, String dedupKey) {
        return notificationJpaRepository.existsByRecipientAndDedupKey(recipientId.value(), dedupKey);
    }

    @Override
    public int markAllRead(UserId recipientId) {
        return notificationJpaRepository.markAllRead(recipientId.value());
    }

    @Override
    public int markReadByTarget(UserId recipientId, NotificationTarget target) {
        return notificationJpaRepository.markReadByTarget(recipientId.value(), target.kind(), target.id());
    }

    @Override
    public long countUnread(UserId recipientId) {
        return notificationJpaRepository.countUnread(recipientId.value());
    }

    @Override
    public List<Notification> findRecentByRecipient(UserId recipientId, int limit) {
        return notificationJpaRepository.findRecent(recipientId.value(), PageRequest.of(0, limit));
    }
}
