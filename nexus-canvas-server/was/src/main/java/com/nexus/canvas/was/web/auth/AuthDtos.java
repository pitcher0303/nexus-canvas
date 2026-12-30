package com.nexus.canvas.was.web.auth;

import com.nexus.canvas.was.security.PendingExternalIdentity;

/// 로그인·가입·외부 계정 선택 화면의 요청과 응답.
public final class AuthDtos {
    private AuthDtos() {
    }

    public record LoginRequest(String loginId, String password) {
    }

    public record RegisterRequest(String loginId, String email, String name, String password) {
    }

    /// 외부 로그인 공급자. id는 `/api/auth/oauth2/{id}`에 쓰고, name은 버튼에 보여 준다.
    public record ProviderResponse(String id, String name) {
    }

    /// 선택 화면에 보여 줄 공급자 값. 새 계정 만들기의 이름·이메일 기본값으로 쓴다.
    public record PendingResponse(String provider, String email, String name, String preferredUsername) {
        static PendingResponse from(PendingExternalIdentity pending) {
            return new PendingResponse(pending.issuer(), pending.email(), pending.name(), pending.preferredUsername());
        }
    }

    /// 새 계정 만들기. 이름·이메일을 비우면 공급자 값을 쓴다. loginId는 사용자가 정한다.
    public record CreateAccountRequest(String loginId, String email, String name) {
    }

    /// 기존 계정에 연결. 그 계정의 아이디·비밀번호로 확인한다.
    public record LinkAccountRequest(String loginId, String password) {
    }
}
