package com.nexus.canvas.infrastructure.repository.space;

import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.Sprint;
import com.nexus.canvas.domain.space.SprintId;
import com.nexus.canvas.domain.space.SprintRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class SprintRepositoryImpl implements SprintRepository {
    private final SprintJpaRepository sprintJpaRepository;

    @Override
    public Sprint save(Sprint sprint) {
        return sprintJpaRepository.save(sprint);
    }

    @Override
    public Optional<Sprint> findById(SprintId id) {
        return sprintJpaRepository.findById(id);
    }

    @Override
    public List<Sprint> findAllBySpace(SpaceId spaceId) {
        return sprintJpaRepository.findAllBySpace(spaceId.value());
    }

    @Override
    public void delete(Sprint sprint) {
        sprintJpaRepository.delete(sprint);
    }
}
