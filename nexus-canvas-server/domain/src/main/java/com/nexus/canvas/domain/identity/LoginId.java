package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.regex.Pattern;

/**
 * 로그인 아이디. 대소문자를 구분하지 않으므로 소문자로 저장한다.
 * 영문 소문자·숫자·'.'·'_'·'-' 3~20자. 유일 검사는 저장소가 한다.
 */
@Embeddable
public record LoginId(String value) implements Serializable {

    private static final Pattern FORMAT = Pattern.compile("^[a-z0-9._-]{3,20}$");

    public LoginId {
        value = Guard.text(value, "로그인 ID가 필요합니다").toLowerCase();
        Guard.check(FORMAT.matcher(value).matches(),
                "로그인 ID는 영문 소문자·숫자·'.'·'_'·'-' 3~20자입니다");
    }
}
