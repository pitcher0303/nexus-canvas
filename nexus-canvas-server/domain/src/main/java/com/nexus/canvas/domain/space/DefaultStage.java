package com.nexus.canvas.domain.space;

import lombok.Getter;

@Getter
public enum DefaultStage {
    TODO("할 일"),
    WORKING("진행 중"),
    DONE("완료");

    private final String name;

    DefaultStage(String name) {
        this.name = name;
    }
}
