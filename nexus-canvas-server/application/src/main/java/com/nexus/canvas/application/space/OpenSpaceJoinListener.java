package com.nexus.canvas.application.space;

import com.nexus.canvas.domain.identity.UserRegistered;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/// 가입한 사용자를 전체 공개 스페이스에 넣는다.
/// 가입 트랜잭션 안에서 바로 처리한다 (`@EventListener`). 여기서 생기는 `SpaceEvent.MemberAdded`가
/// 같은 트랜잭션의 BEFORE_COMMIT 리스너(스페이스 방 멤버)로 이어지게 하려는 것이다.
@Component
@RequiredArgsConstructor
class OpenSpaceJoinListener {

    private final SpaceCommandService spaces;

    @EventListener
    void on(UserRegistered event) {
        spaces.joinOpenSpaces(event.userId());
    }
}
