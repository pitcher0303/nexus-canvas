package com.nexus.canvas.domain.space;

import java.util.List;
import java.util.Optional;

/**
 * 스프린트 저장소 (구현은 infrastructure).
 */
public interface SprintRepository {

    Sprint save(Sprint sprint);

    Optional<Sprint> findById(SprintId id);

    List<Sprint> findAllBySpace(SpaceId spaceId);

    void delete(Sprint sprint);
}
