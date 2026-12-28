package com.nexus.canvas.application.space;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/// 스페이스에 대한 권한 확인. `Space`는 전역 역할을 모르므로 거부(403)는 여기서 한다.
///
/// - 멤버: 그 스페이스의 멤버 전원
/// - 관리자: 스페이스 `MANAGER`, 또는 전역 `ADMIN`·`SYSTEM_ADMIN` (멤버가 아니어도 관리할 수 있다)
@Component
@RequiredArgsConstructor
public class SpaceAccess {
    private final SpaceRepository spaceRepository;
    private final UserRepository userRepository;

    public Space load(SpaceId id) {
        return spaceRepository.findById(id)
                .orElseThrow(() -> new DomainException.NotFound("스페이스를 찾을 수 없습니다"));
    }

    /// 멤버만 (전역 관리자도 멤버가 아니면 안 된다). 노드·스테이지 편집, 즐겨찾기에 쓴다.
    public Space requireMember(SpaceId id, UserId actor) {
        Space space = load(id);
        if (!space.isMember(actor)) {
            throw new DomainException.Forbidden("스페이스 멤버만 할 수 있습니다");
        }
        return space;
    }

    /// 멤버이거나 전역 관리자. 스페이스를 읽는 데 쓴다.
    public Space requireMemberOrAdmin(SpaceId id, UserId actor) {
        Space space = load(id);
        if (!space.isMember(actor) && !isAdmin(actor)) {
            throw new DomainException.Forbidden("스페이스 멤버만 볼 수 있습니다");
        }
        return space;
    }

    /// 스페이스 관리자이거나 전역 관리자. 키·멤버·보관·스테이지 삭제에 쓴다.
    public Space requireManager(SpaceId id, UserId actor) {
        Space space = load(id);
        if (!space.isManager(actor) && !isAdmin(actor)) {
            throw new DomainException.Forbidden("스페이스 관리자만 할 수 있습니다");
        }
        return space;
    }

    public boolean isAdmin(UserId actor) {
        return userRepository.findById(actor).map(User::isAdmin).orElse(false);
    }
}
