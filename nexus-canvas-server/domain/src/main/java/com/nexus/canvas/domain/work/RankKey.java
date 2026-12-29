package com.nexus.canvas.domain.work;

import com.nexus.canvas.domain.common.Guard;
import java.util.ArrayList;
import java.util.List;

/// 형제 순서 키 (LexoRank 계열). 키는 소수 `0.d1d2d3…`의 자릿수 문자열이고, 문자열 사전순이 곧 순서다.
/// 두 이웃 사이에 새 키를 끼워 넣을 수 있어서, 노드를 옮길 때 **옮기는 노드 하나만** 바뀐다
/// (정수 순서처럼 뒤따르는 형제를 모두 다시 쓰지 않는다).
///
/// - 자릿수는 `0-9a-z`(36진). 대소문자·로캘에 따라 정렬이 달라지지 않도록 소문자와 숫자만 쓴다.
/// - 키는 비어 있지 않고, 맨 끝 자리가 `0`이면 안 된다 (`1`과 `10`이 같은 값이 되어 순서가 모호해지므로).
/// - 키가 [#MAX_LENGTH]보다 길어지면 호출하는 쪽이 같은 상위의 형제를 [#spread]로 다시 나눈다.
///
/// 웹의 `nodeRules.ts`도 같은 알고리즘·같은 예시를 쓴다 (`docs/nexus-canvas-server/domain-model.md`의 예시 표).
public final class RankKey {

    static final String DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";
    static final int BASE = DIGITS.length();

    /// 이 길이를 넘는 키가 나오면 형제를 다시 나눈다.
    public static final int MAX_LENGTH = 24;

    private RankKey() {
    }

    /// 형제가 하나도 없을 때의 첫 키
    public static String initial() {
        return between(null, null);
    }

    /// `before`와 `after` 사이의 키. 둘 다 사전순으로 `before < after`여야 한다. null은 "그쪽에 이웃이 없음".
    public static String between(String before, String after) {
        if (before != null) {
            requireValid(before);
        }
        if (after != null) {
            requireValid(after);
        }
        Guard.check(before == null || after == null || before.compareTo(after) < 0,
                "순서 키가 뒤집혔거나 같습니다");
        return midpoint(before == null ? "" : before, after);
    }

    /// `before`와 `after` 사이에 `count`개의 키를 순서대로 만든다 (삭제한 노드의 하위를 끼워 넣을 때).
    public static List<String> betweenMany(String before, String after, int count) {
        Guard.check(count >= 0, "개수는 0 이상입니다");
        List<String> keys = new ArrayList<>(count);
        fill(before, after, count, keys);
        return keys;
    }

    /// 형제 `count`개를 다시 고르게 나눌 때의 키. 사이사이에 끼워 넣을 틈을 남긴다.
    public static List<String> spread(int count) {
        Guard.check(count >= 0, "개수는 0 이상입니다");
        List<String> keys = new ArrayList<>(count);
        if (count == 0) {
            return keys;
        }
        int width = 1;
        long space = BASE;
        while (space < 4L * (count + 1)) {
            space *= BASE;
            width++;
        }
        long step = space / (count + 1);
        for (int i = 1; i <= count; i++) {
            keys.add(encode(step * i, width));
        }
        return keys;
    }

    /// 형식이 맞는 키인지: 비어 있지 않고 `0-9a-z`만 쓰며 끝이 `0`이 아니다.
    public static boolean isValid(String key) {
        if (key == null || key.isEmpty() || key.charAt(key.length() - 1) == '0') {
            return false;
        }
        for (int i = 0; i < key.length(); i++) {
            if (DIGITS.indexOf(key.charAt(i)) < 0) {
                return false;
            }
        }
        return true;
    }

    private static void requireValid(String key) {
        Guard.check(isValid(key), "순서 키 형식이 올바르지 않습니다");
    }

    private static void fill(String before, String after, int count, List<String> out) {
        if (count == 0) {
            return;
        }
        if (count == 1) {
            out.add(between(before, after));
            return;
        }
        int left = count / 2;
        String middle = between(before, after);
        fill(before, middle, left, out);
        out.add(middle);
        fill(middle, after, count - left - 1, out);
    }

    /// `a`(빈 문자열 = 0)와 `b`(null = 1) 사이의 소수. 둘 다 끝이 `0`이 아니고 `a < b`다.
    private static String midpoint(String a, String b) {
        if (b != null) {
            int n = 0;
            while (n < b.length() && digitAt(a, n) == b.charAt(n)) {
                n++;
            }
            if (n > 0) {
                return b.substring(0, n) + midpoint(a.substring(Math.min(n, a.length())), b.substring(n));
            }
        }
        int digitA = a.isEmpty() ? 0 : DIGITS.indexOf(a.charAt(0));
        int digitB = b != null ? DIGITS.indexOf(b.charAt(0)) : BASE;
        if (digitB - digitA > 1) {
            return String.valueOf(DIGITS.charAt((int) Math.round(0.5 * (digitA + digitB))));
        }
        if (b != null && b.length() > 1) {
            return b.substring(0, 1);
        }
        return DIGITS.charAt(digitA) + midpoint(a.isEmpty() ? "" : a.substring(1), null);
    }

    private static char digitAt(String s, int index) {
        return index < s.length() ? s.charAt(index) : '0';
    }

    private static String encode(long value, int width) {
        char[] chars = new char[width];
        long rest = value;
        for (int i = width - 1; i >= 0; i--) {
            chars[i] = DIGITS.charAt((int) (rest % BASE));
            rest /= BASE;
        }
        int end = width;
        while (end > 1 && chars[end - 1] == '0') {
            end--;
        }
        return new String(chars, 0, end);
    }
}
