package com.nexus.canvas.application.identity;

import com.nexus.canvas.domain.identity.ExternalIdentity;
import com.nexus.canvas.domain.identity.LoginId;
import com.nexus.canvas.domain.identity.UserCredential;
import com.nexus.canvas.domain.identity.UserCredentialRepository;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import jakarta.transaction.Transactional;
import lombok.AllArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Transactional
@Service
public class UserService {
    private final UserRepository userRepository;
    private final UserCredentialRepository userCredentialRepository;

    @Cacheable(cacheNames = "nexus:users",
            key = "#userId",
            unless = "#result == null")
    public Optional<UserView> getUserById(UserId userId) {
        if (userId == null)
            return Optional.empty();
        return userRepository.findById(userId).map(UserView::of);
    }

    public Optional<UserView> getUserByLoginId(LoginId loginId) {
        return userRepository.findByLoginId(loginId).map(UserView::of);
    }

    /// 사용자에게 연결된 외부 계정 목록. 연결이 없거나 로그인 수단 정보가 없으면 빈 목록이다.
    public List<ExternalIdentity> getIdentities(UserId userId) {
        if (userId == null)
            return List.of();
        return userCredentialRepository.findByUserId(userId)
                .map(UserCredential::getIdentities)
                .map(List::copyOf)
                .orElse(List.of());
    }
}
