package com.nexus.canvas.was.security;

import java.io.Serializable;

/// 연결된 계정이 없는 외부 계정으로 처음 온 사람의 정보. `User`를 바로 만들지 않고 세션에만 둔다.
/// 사용자가 선택 화면에서 "새 계정 만들기" 또는 "기존 계정에 연결"을 끝내면 지운다 (domain-model 4.1).
public record PendingExternalIdentity(
        String issuer,
        String subject,
        String email,
        String name,
        String preferredUsername
) implements Serializable {
}
