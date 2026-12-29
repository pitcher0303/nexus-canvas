package com.nexus.canvas.infrastructure.repository.messaging;

import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.Message;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.messaging.MessageRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class MessageRepositoryImpl implements MessageRepository {
    private final MessageJpaRepository messageJpaRepository;

    @Override
    public Message save(Message message) {
        return messageJpaRepository.save(message);
    }

    @Override
    public Optional<Message> findById(MessageId id) {
        return messageJpaRepository.findById(id);
    }

    @Override
    public List<Message> findAllByChannel(ChannelId channelId) {
        return messageJpaRepository.findAllByChannel(channelId.value());
    }

    @Override
    public List<ChannelId> findChannelIdsByFile(FileId fileId) {
        return messageJpaRepository.findChannelIdsByFile(fileId.value()).stream()
                .map(ChannelId::new)
                .toList();
    }
}
