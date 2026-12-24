package com.nexus.canvas.domain.space;

import java.util.List;

/**
 * 스테이지 색 팔레트 (웹앱 domain/statusColors.ts와 같은 값).
 * 목록 밖의 값은 버린다. 색이 없으면 화면이 순서에 따라 기본색을 쓴다.
 */
public final class StageColors {

    public static final List<String> PALETTE = List.of(
            "#8a92a6", // 회색
            "#5f7fc8", // 파랑
            "#7270c4", // 남색
            "#4a97a8", // 청록
            "#5a9a76", // 초록
            "#8c9a56", // 올리브
            "#c09a4e", // 황토
            "#c7825a", // 주황
            "#c07595", // 분홍
            "#9277bd"); // 보라

    private StageColors() {
    }

    /** 팔레트에 있는 색이면 그대로, 아니면 null (기본색 사용) */
    public static String sanitize(String color) {
        if (color == null) {
            return null;
        }
        String lower = color.trim().toLowerCase();
        return PALETTE.contains(lower) ? lower : null;
    }
}
