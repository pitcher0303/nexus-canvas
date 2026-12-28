package com.nexus.canvas.infrastructure.repository.identity;

import com.nexus.canvas.domain.identity.UserCredential;
import com.nexus.canvas.domain.identity.UserId;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface UserCredentialJpaRepository extends JpaRepository<UserCredential, UserId> {

    @Query("select c from UserCredential c join c.identities i "
            + "where i.issuer = :issuer and i.subject = :subject")
    Optional<UserCredential> findByIdentity(@Param("issuer") String issuer, @Param("subject") String subject);
}
