package com.nexus.canvas.was.security;

import com.nexus.canvas.application.identity.UserView;
import com.nexus.canvas.domain.identity.ExternalIdentity;
import com.nexus.canvas.domain.identity.UserId;

import java.util.List;

/// 컨트롤러가 `@NexusUserPrincipal`로 받는 로그인 사용자. 요청마다 [NexusUserPrincipalAspect]가
/// 사용자 정보([UserView])와 연결된 외부 계정([ExternalIdentity])으로 채운다. 세션에는 저장하지 않는다.
public record NexusUser(UserView user, List<ExternalIdentity> identities) {

    public NexusUser {
        identities = identities == null ? List.of() : List.copyOf(identities);
    }

    public UserId userId() {
        return user.id();
    }

    public boolean hasIdentity(String issuer, String subject) {
        return identities.stream().anyMatch(identity -> identity.sameAccount(issuer, subject));
    }
}
