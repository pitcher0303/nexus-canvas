package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.space.SpaceKey;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 노드 표시 키 (예: NX-104). 저장하지 않고 스페이스 키 + 번호로 조립한다.
 * 주소·검색에서 들어온 키를 NodeId로 바꿀 때만 쓴다 (예전 키는 keyHistory도 확인).
 */
public record NodeKey(SpaceKey spaceKey, int number) {

    private static final Pattern FORMAT = Pattern.compile("^([A-Z]{2,5})-(\\d+)$");

    public NodeKey {
        Guard.required(spaceKey, "스페이스 키가 필요합니다");
        Guard.check(number > 0, "노드 번호는 1 이상입니다");
    }

    public static NodeKey parse(String text) {
        Matcher m = FORMAT.matcher(Guard.text(text, "노드 키가 필요합니다"));
        Guard.check(m.matches(), "노드 키 형식이 아닙니다: " + text);
        return new NodeKey(new SpaceKey(m.group(1)), Integer.parseInt(m.group(2)));
    }
}
