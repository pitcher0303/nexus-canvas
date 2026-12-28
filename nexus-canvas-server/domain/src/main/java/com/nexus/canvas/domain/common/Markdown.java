package com.nexus.canvas.domain.common;

import java.util.LinkedHashSet;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/// 마크다운 원문. 본문 속 참조를 뽑는다. 참조는 표시 이름이 아니라 ID를 본문에 넣어 저장한다.
///
/// - 멤버: `@[이서연](u3)` → 사용자 ID `u3`
/// - 노드: `#[NX-104](n7f3)` → 노드 ID `n7f3`
///
/// 이름이 바뀌어도 참조는 유지된다. ID는 문자열로 돌려준다 (common이 다른 컨텍스트의 ID 타입을 모르게).
/// 표시 키(`#NX-104`)를 직접 쳐서 보낸 것을 ID 형식으로 바꾸는 일은 스페이스 키를 아는 서비스의 몫이다.
public record Markdown(String value) {

    private static final Pattern MENTION = Pattern.compile("@\\[[^\\]]*\\]\\(([^)\\s]+)\\)");
    private static final Pattern NODE = Pattern.compile("#\\[[^\\]]*\\]\\(([^)\\s]+)\\)");

    public Markdown {
        value = value == null ? "" : value;
    }

    public boolean isBlank() {
        return value.isBlank();
    }

    /// 본문에서 멘션한 사용자 ID (나온 순서, 중복 없음)
    public Set<String> mentionedUserIds() {
        return extract(MENTION);
    }

    /// 본문에서 언급한 노드 ID (나온 순서, 중복 없음)
    public Set<String> referencedNodeIds() {
        return extract(NODE);
    }

    private Set<String> extract(Pattern pattern) {
        Set<String> ids = new LinkedHashSet<>();
        Matcher matcher = pattern.matcher(value);
        while (matcher.find()) {
            ids.add(matcher.group(1));
        }
        return ids;
    }
}
