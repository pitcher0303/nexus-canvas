package com.nexus.canvas.infrastructure.repository.messaging;

import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.messaging.MessageIndexRepository;
import com.nexus.canvas.domain.messaging.MessageMention;
import com.nexus.canvas.domain.messaging.MessageNodeRef;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Collection;

@AllArgsConstructor
@Repository
public class MessageIndexRepositoryImpl implements MessageIndexRepository {
    private final MessageNodeRefJpaRepository messageNodeRefJpaRepository;
    private final MessageMentionJpaRepository messageMentionJpaRepository;

    @Override
    public void replaceNodeRefs(MessageId messageId, Collection<MessageNodeRef> refs) {
        messageNodeRefJpaRepository.deleteByMessage(messageId.value());
        messageNodeRefJpaRepository.saveAll(refs);
    }

    @Override
    public void replaceMentions(MessageId messageId, Collection<MessageMention> mentions) {
        messageMentionJpaRepository.deleteByMessage(messageId.value());
        messageMentionJpaRepository.saveAll(mentions);
    }

    @Override
    public void deleteByMessage(MessageId messageId) {
        messageNodeRefJpaRepository.deleteByMessage(messageId.value());
        messageMentionJpaRepository.deleteByMessage(messageId.value());
    }
}
