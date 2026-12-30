package com.nexus.canvas.application.file;

import java.io.IOException;
import java.io.InputStream;

/// 올린 파일 내용을 **여러 번** 읽을 수 있는 출처 (원본 저장과 썸네일 만들기에 각각 한 번씩 연다).
/// 여는 쪽이 닫는다 (try-with-resources). 웹 계층의 `MultipartFile`을 application이 모르게 하려는 포트다.
@FunctionalInterface
public interface ContentSource {

    InputStream open() throws IOException;
}
