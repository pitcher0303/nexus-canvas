package com.nexus.canvas.infrastructure.repository.identity;

import com.nexus.canvas.domain.identity.UserCredential;
import com.nexus.canvas.domain.identity.UserCredentialRepository;
import com.nexus.canvas.domain.identity.UserId;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@AllArgsConstructor
@Repository
public class UserCredentialRepositoryImpl implements UserCredentialRepository {
    private final UserCredentialJpaRepository userCredentialJpaRepository;

    @Override
    public UserCredential save(UserCredential credential) {
        return userCredentialJpaRepository.save(credential);
    }

    @Override
    public Optional<UserCredential> findByUserId(UserId userId) {
        return userCredentialJpaRepository.findById(userId);
    }

    @Override
    public Optional<UserCredential> findByIdentity(String issuer, String subject) {
        return userCredentialJpaRepository.findByIdentity(issuer, subject);
    }
}
