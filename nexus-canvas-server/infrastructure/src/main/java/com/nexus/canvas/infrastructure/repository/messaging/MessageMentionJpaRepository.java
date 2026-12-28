package com.nexus.canvas.infrastructure.repository.messaging;

import com.nexus.canvas.domain.messaging.MessageMention;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface MessageMentionJpaRepository extends JpaRepository<MessageMention, Long> {

    @Modifying(flushAutomatically = true)
    @Query("delete from MessageMention m where m.messageId.value = :messageId")
    int deleteByMessage(@Param("messageId") String messageId);
}
