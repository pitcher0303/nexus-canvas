package com.nexus.canvas.infrastructure.repository.identity;

import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface UserJpaRepository extends JpaRepository<User, UserId> {

    @Query("select u from User u where u.loginId.value = :loginId")
    Optional<User> findByLoginId(@Param("loginId") String loginId);

    @Query("select count(u) > 0 from User u where u.loginId.value = :loginId")
    boolean existsByLoginId(@Param("loginId") String loginId);
}
