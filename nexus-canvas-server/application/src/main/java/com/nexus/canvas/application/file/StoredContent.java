package com.nexus.canvas.application.file;

import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;

/// 저장소에서 읽은 파일 내용. 다 쓰면 닫아야 한다 (try-with-resources).
public record StoredContent(InputStream stream, long length, String contentType) implements Closeable {

    @Override
    public void close() throws IOException {
        stream.close();
    }
}
