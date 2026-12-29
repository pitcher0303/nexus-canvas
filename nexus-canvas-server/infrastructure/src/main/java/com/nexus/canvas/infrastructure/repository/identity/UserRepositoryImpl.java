package com.nexus.canvas.infrastructure.repository.identity;

import com.nexus.canvas.domain.identity.LoginId;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class UserRepositoryImpl implements UserRepository {
    private final UserJpaRepository userJpaRepository;

    @Override
    public User save(User user) {
        return userJpaRepository.save(user);
    }

    @Override
    public Optional<User> findById(UserId id) {
        return userJpaRepository.findById(id);
    }

    @Override
    public Optional<User> findByLoginId(LoginId loginId) {
        return userJpaRepository.findByLoginId(loginId.value());
    }

    @Override
    public List<User> findAllByIds(Collection<UserId> ids) {
        return userJpaRepository.findAllById(ids);
    }

    @Override
    public List<User> findAll() {
        return userJpaRepository.findAll();
    }

    @Override
    public long count() {
        return userJpaRepository.count();
    }

    @Override
    public boolean existsByLoginId(LoginId loginId) {
        return userJpaRepository.existsByLoginId(loginId.value());
    }
}
