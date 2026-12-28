package com.nexus.canvas.application.file;

import com.nexus.canvas.domain.file.FileId;

/// 조회용 파일 정보 (응답의 FileRef를 만드는 재료). 내려받기·썸네일 주소는 was가 ID로 만든다.
public record FileView(FileId id, String name, long size, String mime, boolean hasThumbnail) {
}
