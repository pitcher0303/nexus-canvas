package com.nexus.canvas.application.space;

import com.nexus.canvas.application.space.query.SpaceQueryRepository;
import com.nexus.canvas.application.space.query.SpaceView;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 스페이스를 읽는 유스케이스.
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class SpaceQueryService {
    private final SpaceQueryRepository spaceQueryRepository;
    private final SpaceAccess access;

    /// 내가 멤버인 스페이스 전부 (보관된 것 포함)
    public List<SpaceView> mySpaces(UserId me) {
        return spaceQueryRepository.findMySpaces(me);
    }

    /// 스페이스 하나. 멤버이거나 전역 관리자만 볼 수 있다.
    public SpaceView space(UserId viewer, SpaceId id) {
        access.requireMemberOrAdmin(id, viewer);
        return spaceQueryRepository.findSpace(id, viewer)
                .orElseThrow(() -> new DomainException.NotFound("스페이스를 찾을 수 없습니다"));
    }
}
