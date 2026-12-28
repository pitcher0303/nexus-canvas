package com.nexus.canvas.infrastructure.query.file;

import com.nexus.canvas.application.file.FileView;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.file.QStoredFile;
import com.querydsl.core.types.ConstructorExpression;
import com.querydsl.core.types.Projections;

/// 파일 조회 한 줄. QueryDSL 생성자 프로젝션으로 읽고, `FileView`로 바꾼다.
/// 썸네일 키는 있는지 여부만 View에 싣는다.
public record FileRow(FileId id, String name, Long size, String mime, String thumbnailKey) {

    public static ConstructorExpression<FileRow> projection(QStoredFile file) {
        return Projections.constructor(FileRow.class, file.id, file.name, file.size, file.mime, file.thumbnailKey);
    }

    public FileView toView() {
        return new FileView(id, name, size == null ? 0 : size, mime, thumbnailKey != null);
    }
}
