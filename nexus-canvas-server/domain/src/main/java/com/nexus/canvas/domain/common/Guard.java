package com.nexus.canvas.domain.common;

import com.nexus.canvas.domain.common.DomainException.Invalid;

/**
 * 값 검사 도우미. 규칙에 어긋나면 Invalid(400)를 던진다.
 */
public final class Guard {

    private Guard() {
    }

    /** 비어 있지 않은 글자를 요구하고, 앞뒤 공백을 뗀 값을 돌려준다. */
    public static String text(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new Invalid(message);
        }
        return value.trim();
    }

    public static void check(boolean condition, String message) {
        if (!condition) {
            throw new Invalid(message);
        }
    }

    public static <T> T required(T value, String message) {
        if (value == null) {
            throw new Invalid(message);
        }
        return value;
    }
}
