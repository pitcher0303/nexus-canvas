package com.nexus.canvas.domain.space;

import com.nexus.canvas.domain.common.Color;
import com.nexus.canvas.domain.common.DomainException;
import java.util.List;

/**
 * 스테이지 색 팔레트 (웹앱 domain/statusColors.ts와 같은 값).
 * 목록 밖의 값은 버린다. 색이 없으면 화면이 순서에 따라 기본색을 쓴다.
 */
public final class StageColors {

    public static final List<Color> PALETTE = List.of(
            new Color("#8a92a6"), // 회색
            new Color("#5f7fc8"), // 파랑
            new Color("#7270c4"), // 남색
            new Color("#4a97a8"), // 청록
            new Color("#5a9a76"), // 초록
            new Color("#8c9a56"), // 올리브
            new Color("#c09a4e"), // 황토
            new Color("#c7825a"), // 주황
            new Color("#c07595"), // 분홍
            new Color("#9277bd")); // 보라

    private StageColors() {
    }

    /** 팔레트에 있는 색이면 그대로, 아니면 null (기본색 사용) */
    public static Color sanitize(Color color) {
        return color != null && PALETTE.contains(color) ? color : null;
    }

    /** 글자로 받은 색을 팔레트에서 찾는다. 형식이 틀리거나 팔레트 밖이면 null */
    public static Color parse(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return sanitize(new Color(raw));
        } catch (DomainException.Invalid e) {
            return null;
        }
    }
}
