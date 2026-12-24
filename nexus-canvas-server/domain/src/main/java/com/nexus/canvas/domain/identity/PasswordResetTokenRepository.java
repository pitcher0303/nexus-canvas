package com.nexus.canvas.domain.identity;

import java.time.Instant;
import java.util.Optional;

/**
 * 비밀번호 재설정 토큰 저장소 (구현은 infrastructure).
 */
public interface PasswordResetTokenRepository {

    PasswordResetToken save(PasswordResetToken token);

    /** 메일로 보낸 원문 토큰의 해시로 찾는다. */
    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    /** 만료되었거나 쓴 토큰을 지운다 (배치). 지운 수를 돌려준다. */
    int deleteExpiredOrUsed(Instant now);
}
