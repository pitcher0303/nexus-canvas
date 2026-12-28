package com.nexus.canvas.domain.focus;

import com.nexus.canvas.domain.identity.UserId;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/// 포커스 저장소 (구현은 infrastructure). 모두 주인(owner) 기준으로 찾는다.
public interface FocusRepository {

    Focus save(Focus focus);

    Optional<Focus> findById(FocusId id);

    void delete(Focus focus);

    /// 내 포커스 전부 (`GET /focuses`)
    List<Focus> findAllByOwner(UserId ownerId);

    /// 그 날 시작하는 내 미완료 포커스. 같은 제목이 겹치는지 볼 때 쓴다.
    List<Focus> findOpenByOwnerAndDate(UserId ownerId, LocalDate date);

    /// 마지막 날이 오늘보다 앞선 내 미완료 포커스. 오늘로 옮길 때 쓴다.
    List<Focus> findOverdueByOwner(UserId ownerId, LocalDate today);
}
