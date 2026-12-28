package com.nexus.canvas.domain.common;

/// 도메인 규칙 위반. API 층에서 { message }와 상태 코드로 바꾼다.
public abstract class DomainException extends RuntimeException {

    protected DomainException(String message) {
        super(message);
    }

    /// 404
    public static class NotFound extends DomainException {
        public NotFound(String message) {
            super(message);
        }
    }

    /// 400
    public static class Invalid extends DomainException {
        public Invalid(String message) {
            super(message);
        }
    }

    /// 403
    public static class Forbidden extends DomainException {
        public Forbidden(String message) {
            super(message);
        }
    }

    /// 409
    public static class Conflict extends DomainException {
        public Conflict(String message) {
            super(message);
        }
    }

    /// 413
    public static class PayloadTooLarge extends DomainException {
        public PayloadTooLarge(String message) {
            super(message);
        }
    }
}
