package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.Guard;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * 사용자 태그 (값 객체). 만들 때 정규화한다: 앞의 '#'·공백을 떼고, 빈 값과 중복을 지우며,
 * 최대 10개·각 20자. 첫 번째 태그가 대표 태그다. 불변이다.
 */
public record UserTags(List<String> values) {
    public static final int MAX_COUNT = 10;
    public static final int MAX_LENGTH = 20;

    public UserTags {
        values = normalize(values);
    }

    public static UserTags empty() {
        return new UserTags(List.of());
    }

    /** 대표 태그 (없으면 null) */
    public String main() {
        return values.isEmpty() ? null : values.get(0);
    }

    public boolean isEmpty() {
        return values.isEmpty();
    }

    private static List<String> normalize(List<String> raw) {
        Set<String> tags = new LinkedHashSet<>();
        for (String item : raw == null ? List.<String>of() : raw) {
            String tag = strip(item);
            if (tag.isEmpty()) {
                continue;
            }
            Guard.check(tag.length() <= MAX_LENGTH, "태그는 " + MAX_LENGTH + "자까지 쓸 수 있습니다");
            tags.add(tag);
        }
        Guard.check(tags.size() <= MAX_COUNT, "태그는 " + MAX_COUNT + "개까지 쓸 수 있습니다");
        return List.copyOf(tags);
    }

    private static String strip(String item) {
        if (item == null) {
            return "";
        }
        int start = 0;
        while (start < item.length()
                && (item.charAt(start) == '#' || Character.isWhitespace(item.charAt(start)))) {
            start++;
        }
        return item.substring(start).trim();
    }
}
