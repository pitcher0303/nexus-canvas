package com.nexus.canvas.infrastructure.repository.space;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.space.SpaceRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class SpaceRepositoryImpl implements SpaceRepository {
    private final SpaceJpaRepository spaceJpaRepository;

    @Override
    public Space save(Space space) {
        return spaceJpaRepository.save(space);
    }

    @Override
    public Optional<Space> findById(SpaceId id) {
        return spaceJpaRepository.findById(id);
    }

    @Override
    public Optional<Space> findByKeyOrHistory(SpaceKey key) {
        return spaceJpaRepository.findByKeyOrHistory(key.value());
    }

    @Override
    public List<Space> findAllByMember(UserId userId) {
        return spaceJpaRepository.findAllByMember(userId.value());
    }

    @Override
    public List<Space> findAllOpenToAll() {
        return spaceJpaRepository.findAllByOpenToAllTrue();
    }

    @Override
    public boolean isKeyAvailable(SpaceKey key, SpaceId self) {
        if (self == null) {
            return !spaceJpaRepository.existsKeyUsed(key.value());
        }
        return !spaceJpaRepository.existsKeyUsedByOther(key.value(), self.value());
    }
}
