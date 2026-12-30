package com.nexus.canvas.application.identity;

/// 로그인 실패 (401). 이유마다 메시지를 나눈다 (명세: 없는 아이디·비밀번호 오류·비활성을 구분해 알려 준다).
public class LoginFailedException extends RuntimeException {

    public enum Reason {
        UNKNOWN_LOGIN_ID("존재하지 않는 아이디입니다"),
        WRONG_PASSWORD("비밀번호가 올바르지 않습니다"),
        NO_PASSWORD("비밀번호로 로그인할 수 없는 계정입니다. 외부 계정으로 로그인하세요"),
        DEACTIVATED("비활성화된 계정입니다");

        private final String message;

        Reason(String message) {
            this.message = message;
        }
    }

    private final Reason reason;

    public LoginFailedException(Reason reason) {
        super(reason.message);
        this.reason = reason;
    }

    public Reason getReason() {
        return reason;
    }
}
