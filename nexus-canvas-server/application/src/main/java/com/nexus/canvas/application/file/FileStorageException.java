package com.nexus.canvas.application.file;

/// 파일 저장소(S3 호환)가 요청을 처리하지 못했다 (연결 실패, 인증·권한 오류, 버킷 없음 등).
/// 사용자의 잘못이 아니라 서버 설정이나 저장소 상태 문제이므로 502로 알리고 원인은 로그에 남긴다.
public class FileStorageException extends RuntimeException {

    public FileStorageException(String message, Throwable cause) {
        super(message, cause);
    }
}
