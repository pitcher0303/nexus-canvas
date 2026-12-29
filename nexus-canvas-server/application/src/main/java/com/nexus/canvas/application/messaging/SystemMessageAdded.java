package com.nexus.canvas.application.messaging;

import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.MessageId;

/// 시스템 메시지(들어옴·나감, 스레드 종료 등)가 남았다는 응용 이벤트. 시스템 메시지는 도메인 이벤트를
/// 기록하지 않으므로, 커밋 뒤 실시간으로 알리려고 따로 발행한다 ([MessageRealtimeListener]).
record SystemMessageAdded(MessageId messageId, ChannelId channelId) {
}
