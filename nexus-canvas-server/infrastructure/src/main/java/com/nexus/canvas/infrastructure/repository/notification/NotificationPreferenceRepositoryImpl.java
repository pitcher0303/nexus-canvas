package com.nexus.canvas.infrastructure.repository.notification;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.notification.NotificationPreference;
import com.nexus.canvas.domain.notification.NotificationPreferenceRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class NotificationPreferenceRepositoryImpl implements NotificationPreferenceRepository {
    private final NotificationPreferenceJpaRepository notificationPreferenceJpaRepository;

    @Override
    public NotificationPreference save(NotificationPreference preference) {
        return notificationPreferenceJpaRepository.save(preference);
    }

    @Override
    public Optional<NotificationPreference> findByUser(UserId userId) {
        return notificationPreferenceJpaRepository.findByUser(userId.value());
    }

    @Override
    public List<NotificationPreference> findAllByUsers(Collection<UserId> userIds) {
        if (userIds.isEmpty()) {
            return List.of();
        }
        return notificationPreferenceJpaRepository.findAllByUsers(userIds.stream().map(UserId::value).toList());
    }
}
