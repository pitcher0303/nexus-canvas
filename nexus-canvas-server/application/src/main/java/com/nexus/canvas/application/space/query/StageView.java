package com.nexus.canvas.application.space.query;

import com.nexus.canvas.domain.common.Color;
import com.nexus.canvas.domain.space.StageId;

/// 스테이지 한 칸. 색이 없으면(null) 화면이 순서에 따라 기본색을 쓴다.
public record StageView(StageId id, String name, boolean done, Color color) {
}
