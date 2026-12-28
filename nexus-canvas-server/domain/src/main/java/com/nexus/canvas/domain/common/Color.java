package com.nexus.canvas.domain.common;

import jakarta.persistence.Embeddable;
import java.util.regex.Pattern;

/**
 * 색 (값 객체). "#rrggbb" 형식만 허용하고 소문자로 맞춘다. 불변이다.
 * 어떤 색을 쓸 수 있는지(팔레트)는 쓰는 쪽의 규칙이다 (예: StageColors).
 * "색 없음"은 이 객체가 아니라 null로 나타낸다.
 */
@Embeddable
public record Color(String value) {

    private static final Pattern FORMAT = Pattern.compile("^#[0-9a-fA-F]{6}$");

    public Color {
        value = Guard.text(value, "색이 필요합니다");
        Guard.check(FORMAT.matcher(value).matches(), "색은 #rrggbb 형식입니다");
        value = value.toLowerCase();
    }
}
