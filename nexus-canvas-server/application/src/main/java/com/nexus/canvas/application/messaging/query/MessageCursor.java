package com.nexus.canvas.application.messaging.query;

import com.nexus.canvas.domain.messaging.MessageId;
import java.time.Instant;

/// 메시지 목록을 쪽 나눌 때의 기준점. 이 메시지보다 오래된 것을 읽는다 (시각이 같으면 ID로 가른다).
/// 쪽 번호(offset)로 나누면 새 메시지가 올 때 같은 메시지가 겹치거나 빠지므로 기준점을 쓴다.
public record MessageCursor(Instant at, MessageId id) {
}
