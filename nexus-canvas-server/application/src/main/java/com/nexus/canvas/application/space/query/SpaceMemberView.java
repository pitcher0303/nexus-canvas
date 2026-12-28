package com.nexus.canvas.application.space.query;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceRole;

/// 스페이스 멤버 한 줄 (사용자 ID와 스페이스 역할). 이름은 사용자 목록에서 붙인다.
public record SpaceMemberView(UserId userId, SpaceRole role) {
}
