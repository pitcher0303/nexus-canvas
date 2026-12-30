package com.nexus.canvas.application.file;

/// 파일 내용을 저장소(S3 호환, Garage)에 읽고 쓰는 포트. 구현은 infrastructure(`storage/s3`)가 한다.
/// 키는 도메인이 정한다 ([com.nexus.canvas.domain.file.StoredFile#getStorageKey]). 여기서는 받은 키로만 일한다.
public interface FileStorage {

    /// 내용을 키에 저장한다. length는 바이트 수이고, 같은 키가 있으면 덮어쓴다.
    /// 내용은 **여러 번 열 수 있는 출처**로 받는다: 저장소 클라이언트가 서명을 위해 한 번 읽고 보내려고 다시 읽거나
    /// 재시도할 때 새로 열어야 하기 때문이다 (한 번만 읽을 수 있는 스트림을 받으면 두 번째 읽기에서 실패한다).
    void put(String key, ContentSource content, long length, String contentType);

    /// 키의 내용을 읽는다. 없으면 [com.nexus.canvas.domain.common.DomainException.NotFound].
    /// 돌려받은 쪽이 [StoredContent]를 닫아야 한다.
    StoredContent get(String key);

    /// 키의 내용을 지운다. 없어도 오류 없이 끝난다.
    void delete(String key);
}
