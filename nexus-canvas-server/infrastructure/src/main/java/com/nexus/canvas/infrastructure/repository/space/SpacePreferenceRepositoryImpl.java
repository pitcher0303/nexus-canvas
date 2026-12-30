package com.nexus.canvas.infrastructure.repository.space;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpacePreference;
import com.nexus.canvas.domain.space.SpacePreferenceRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class SpacePreferenceRepositoryImpl implements SpacePreferenceRepository {
    private final SpacePreferenceJpaRepository spacePreferenceJpaRepository;

    @Override
    public SpacePreference save(SpacePreference preference) {
        return spacePreferenceJpaRepository.save(preference);
    }

    @Override
    public Optional<SpacePreference> findByUserAndSpace(UserId userId, SpaceId spaceId) {
        return spacePreferenceJpaRepository.findByUserAndSpace(userId.value(), spaceId.value());
    }

    @Override
    public List<SpacePreference> findAllByUser(UserId userId) {
        return spacePreferenceJpaRepository.findAllByUser(userId.value());
    }

    @Override
    public List<UserId> findUsersWhoPinned(SpaceId spaceId) {
        return spacePreferenceJpaRepository.findPinnedBySpace(spaceId.value()).stream()
                .map(SpacePreference::getUserId).toList();
    }
}
