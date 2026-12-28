package com.nexus.canvas.infrastructure.repository.identity;

import com.nexus.canvas.domain.identity.PasswordResetToken;
import com.nexus.canvas.domain.identity.PasswordResetTokenRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class PasswordResetTokenRepositoryImpl implements PasswordResetTokenRepository {
    private final PasswordResetTokenJpaRepository passwordResetTokenJpaRepository;

    @Override
    public PasswordResetToken save(PasswordResetToken token) {
        return passwordResetTokenJpaRepository.save(token);
    }

    @Override
    public Optional<PasswordResetToken> findByTokenHash(String tokenHash) {
        return passwordResetTokenJpaRepository.findByTokenHash(tokenHash);
    }

    @Override
    public int deleteExpiredOrUsed(Instant now) {
        return passwordResetTokenJpaRepository.deleteExpiredOrUsed(now);
    }
}
