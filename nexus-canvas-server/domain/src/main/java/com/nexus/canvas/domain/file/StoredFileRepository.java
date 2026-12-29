package com.nexus.canvas.domain.file;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/// 올린 파일 정보 저장소 (구현은 infrastructure).
public interface StoredFileRepository {

    StoredFile save(StoredFile file);

    Optional<StoredFile> findById(FileId id);

    /// 여러 파일을 한 번에 (응답의 FileRef를 조립할 때). 없는 ID는 건너뛴다.
    List<StoredFile> findAllByIds(Collection<FileId> ids);

    void delete(StoredFile file);
}
