package com.nexus.canvas.infrastructure.repository.messaging;

import com.nexus.canvas.domain.messaging.MessageNodeRef;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface MessageNodeRefJpaRepository extends JpaRepository<MessageNodeRef, Long> {

    @Modifying(flushAutomatically = true)
    @Query("delete from MessageNodeRef r where r.messageId.value = :messageId")
    int deleteByMessage(@Param("messageId") String messageId);
}
