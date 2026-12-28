package com.nexus.canvas.infrastructure.repository.identity;

import com.nexus.canvas.domain.identity.PasswordResetToken;
import com.nexus.canvas.domain.identity.PasswordResetTokenId;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface PasswordResetTokenJpaRepository extends JpaRepository<PasswordResetToken, PasswordResetTokenId> {

    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    /// 만료되었거나(now ≥ expiresAt) 쓴 토큰을 지운다. 호출하는 쪽에 트랜잭션이 있어야 한다.
    @Modifying
    @Query("delete from PasswordResetToken t where t.usedAt is not null or t.expiresAt <= :now")
    int deleteExpiredOrUsed(@Param("now") Instant now);
}
