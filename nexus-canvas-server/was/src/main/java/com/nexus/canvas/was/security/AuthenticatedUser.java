package com.nexus.canvas.was.security;

import com.nexus.canvas.domain.identity.UserId;

import java.io.Serializable;

/// 세션에 저장되는 로그인 정보 (`Authentication`의 principal). 사용자 ID만 가진다.
/// 세션(Redis 등)에 직렬화되므로 작게 두고, 컨트롤러가 받는 [NexusUser]는 요청마다 [NexusUserPrincipalAspect]가 만든다.
public record AuthenticatedUser(UserId userId) implements Serializable {
}
