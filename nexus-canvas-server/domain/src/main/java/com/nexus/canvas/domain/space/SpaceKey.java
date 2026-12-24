package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.Embeddable;

import java.io.Serializable;
import java.util.regex.Pattern;

/**
 * 스페이스 표시 키. 영문 대문자 2~5자 (예: NX). 노드 표시 키(NX-104)의 앞부분이다.
 * 바꿀 수 있고, 노드·채널은 내부 ID로 연결되므로 영향이 없다.
 */
@Embeddable
public record SpaceKey(String value) implements Serializable {

    private static final Pattern FORMAT = Pattern.compile("^[A-Z]{2,5}$");

    public SpaceKey {
        value = Guard.text(value, "스페이스 키가 필요합니다");
        Guard.check(FORMAT.matcher(value).matches(), "스페이스 키는 영문 대문자 2~5자입니다");
    }

    /**
     * 노드 표시 키를 만든다. 예: NX + 104 → NX-104
     */
    public String nodeKey(int number) {
        return value + "-" + number;
    }
}
