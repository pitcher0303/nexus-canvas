package com.nexus.canvas.was.security;

import com.nexus.canvas.domain.identity.UserId;

/// 로그인한 사용자. 컨트롤러는 `@AuthenticationPrincipal`로 받는다.
public record AuthenticatedUser(UserId userId) {
}
