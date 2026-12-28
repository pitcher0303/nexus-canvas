package com.nexus.canvas.application.file;

import java.io.InputStream;
import java.util.Optional;

/// 이미지를 줄여 썸네일을 만드는 포트. 구현은 infrastructure(`image`)가 한다 (나중).
/// 어떤 파일이 썸네일 대상인지는 도메인([com.nexus.canvas.domain.file.StoredFile#isThumbnailable])이 정하고,
/// 여기서는 어떻게 줄이는가(크기·형식)만 정한다.
public interface ThumbnailMaker {

    /// 원본 이미지로 썸네일 이미지의 바이트를 만든다. 이미지를 읽지 못하면 비어 있다.
    Optional<byte[]> make(InputStream image, String mime);
}
