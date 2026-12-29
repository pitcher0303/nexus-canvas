package com.nexus.canvas.application.messaging;

import com.nexus.canvas.domain.messaging.ChannelId;

/// 방이 새로 생기거나 이름·멤버가 바뀌었다는 응용 이벤트. 서비스가 발행하고, 커밋된 뒤 멤버 모두에게
/// `channel.updated`를 보낸다 (`ChannelRealtimeListener`). 도메인 이벤트(`ChannelEvent`)는 입·퇴장 알림이
/// 켜진 경우와 종료·다시 열림만 기록하므로, 그것만으로는 새 방이나 이름 변경을 알릴 수 없다.
public record ChannelChanged(ChannelId channelId) {
}
