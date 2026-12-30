package com.nexus.canvas.was.web;

import com.nexus.canvas.application.file.FileStorageException;
import com.nexus.canvas.application.identity.LoginFailedException;
import com.nexus.canvas.domain.common.DomainException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

/// 오류를 `{ "message": "사람이 읽을 문장" }`과 상태 코드로 바꾼다 (프론트가 message를 토스트로 보여 준다).
@Slf4j
@RestControllerAdvice
public class ApiExceptionHandler {

    public record ErrorResponse(String message) {
    }

    @ExceptionHandler(DomainException.class)
    ResponseEntity<ErrorResponse> domain(DomainException exception) {
        HttpStatus status = switch (exception) {
            case DomainException.NotFound ignored -> HttpStatus.NOT_FOUND;
            case DomainException.Invalid ignored -> HttpStatus.BAD_REQUEST;
            case DomainException.Forbidden ignored -> HttpStatus.FORBIDDEN;
            case DomainException.Conflict ignored -> HttpStatus.CONFLICT;
            case DomainException.PayloadTooLarge ignored -> HttpStatus.CONTENT_TOO_LARGE;
            default -> HttpStatus.INTERNAL_SERVER_ERROR;
        };
        return ResponseEntity.status(status).body(new ErrorResponse(exception.getMessage()));
    }

    /// 로그인 실패 (없는 아이디, 비밀번호 오류, 비활성 계정 등). 이유마다 메시지가 다르다.
    @ExceptionHandler(LoginFailedException.class)
    ResponseEntity<ErrorResponse> loginFailed(LoginFailedException exception) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new ErrorResponse(exception.getMessage()));
    }

    /// 로그인 상태가 유효하지 않다 (사용자가 없어졌거나 비활성화되어 세션이 끝났다).
    @ExceptionHandler(AuthenticationException.class)
    ResponseEntity<ErrorResponse> authentication(AuthenticationException exception) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new ErrorResponse(exception.getMessage()));
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    ResponseEntity<ErrorResponse> optimisticLock() {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponse("다른 사람이 먼저 바꿨습니다. 새로 불러온 뒤 다시 시도하세요"));
    }

    /// 스페이스 잠금을 기다리다 시간이 지났거나 교착으로 밀렸다. 잠시 뒤 다시 시도하면 된다.
    @ExceptionHandler(PessimisticLockingFailureException.class)
    ResponseEntity<ErrorResponse> pessimisticLock(PessimisticLockingFailureException exception) {
        log.warn("잠금을 얻지 못했습니다", exception);
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponse("다른 사람이 같은 스페이스를 바꾸는 중입니다. 잠시 뒤 다시 시도하세요"));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ErrorResponse> integrity() {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(new ErrorResponse("이미 있는 값과 겹칩니다"));
    }

    /// 파일 저장소 문제 (연결·인증·버킷). 사용자 탓이 아니라 서버 설정 문제이므로 원인은 로그에만 남긴다.
    @ExceptionHandler(FileStorageException.class)
    ResponseEntity<ErrorResponse> storage(FileStorageException exception) {
        log.error("파일 저장소 오류", exception);
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(new ErrorResponse("파일 저장소에 문제가 있어 처리하지 못했습니다"));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<ErrorResponse> tooLarge() {
        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE)
                .body(new ErrorResponse("파일은 100MB까지 올릴 수 있습니다"));
    }

    @ExceptionHandler(MissingServletRequestPartException.class)
    ResponseEntity<ErrorResponse> missingPart() {
        return ResponseEntity.badRequest().body(new ErrorResponse("올릴 파일이 필요합니다"));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ErrorResponse> badRequest(HttpMessageNotReadableException exception) {
        log.debug("요청 본문을 읽지 못했습니다", exception);
        return ResponseEntity.badRequest().body(new ErrorResponse("요청 형식이 올바르지 않습니다"));
    }
}
