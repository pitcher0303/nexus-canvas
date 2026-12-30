package com.nexus.canvas.application.identity;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.ExternalIdentity;
import com.nexus.canvas.domain.identity.LoginId;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserCredential;
import com.nexus.canvas.domain.identity.UserCredentialRepository;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.identity.UserTags;
import jakarta.transaction.Transactional;
import lombok.AllArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.Comparator;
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

    /// 사용자 전체 (이름순). 비활성(퇴사)도 넣는다: 옛 메시지·담당 노드에 이름을 보여야 하므로.
    /// 멘션·담당자·초대처럼 고르는 목록에서는 웹이 비활성을 뺀다.
    public List<UserView> getUsers() {
        return userRepository.findAll().stream()
                .map(UserView::of)
                .sorted(Comparator.comparing(UserView::name))
                .toList();
    }

    /// 내 태그를 통째로 바꾼다. 앞의 `#`·공백 정리, 중복·빈 값 제거, 10개·20자 검사는 [UserTags]가 한다 (어기면 400).
    @CacheEvict(cacheNames = "nexus:users", key = "#userId")
    public UserView changeTags(UserId userId, List<String> tags) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new DomainException.NotFound("사용자를 찾을 수 없습니다"));
        user.changeTags(new UserTags(tags));
        return UserView.of(userRepository.save(user));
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
