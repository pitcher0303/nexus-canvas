package com.nexus.canvas.application.file;

import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.identity.UserId;

/// 파일을 읽을 수 있는지 묻는 조회 포트 (구현은 infrastructure, QueryDSL). `FileAccessPolicy` 규칙의 질문 부분이다.
///
/// 올린 사람은 서비스가 먼저 확인하고, 여기서는 **붙은 곳**으로 판단한다.
/// - 삭제되지 않은 메시지에 붙어 있고, 보는 사람이 그 방의 멤버이다.
/// - 삭제되지 않은 노드에 직접 붙어 있고, 보는 사람이 그 노드 스페이스의 멤버이다.
public interface FileAccessQueryRepository {

    boolean isReadableByAttachment(FileId fileId, UserId viewer);
}
