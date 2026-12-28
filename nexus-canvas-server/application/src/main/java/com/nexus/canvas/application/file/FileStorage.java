package com.nexus.canvas.application.file;

import java.io.InputStream;

/// 파일 내용을 저장소(S3 호환, Garage)에 읽고 쓰는 포트. 구현은 infrastructure(`storage/s3`)가 한다.
/// 키는 도메인이 정한다 ([com.nexus.canvas.domain.file.StoredFile#getStorageKey]). 여기서는 받은 키로만 일한다.
public interface FileStorage {

    /// 내용을 키에 저장한다. length는 바이트 수이고, 같은 키가 있으면 덮어쓴다.
    void put(String key, InputStream content, long length, String contentType);

    /// 키의 내용을 읽는다. 없으면 [com.nexus.canvas.domain.common.DomainException.NotFound].
    /// 돌려받은 쪽이 [StoredContent]를 닫아야 한다.
    StoredContent get(String key);

    /// 키의 내용을 지운다. 없어도 오류 없이 끝난다.
    void delete(String key);
}
