package com.nexus.canvas.domain.messaging;

import java.util.List;
import java.util.Optional;

/// 메시지 저장소 (구현은 infrastructure).
public interface MessageRepository {

    Message save(Message message);

    Optional<Message> findById(MessageId id);

    /// 한 방의 메시지를 오래된 순으로 (삭제된 메시지 포함). 페이지 나누기는 조회 포트가 맡는다.
    List<Message> findAllByChannel(ChannelId channelId);
}
