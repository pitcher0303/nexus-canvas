package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.Embeddable;
import java.time.Instant;

/// 공유한 메시지의 원글 정보. 공유한 것을 다시 공유하면 처음 원글을 가리킨다.
/// (userId는 원래 쓴 사람, at은 원글의 시각)
@Embeddable
public record SharedFrom(ChannelId channelId, MessageId messageId, UserId userId, Instant at) {

    public SharedFrom {
        Guard.required(channelId, "원글의 대화방이 필요합니다");
        Guard.required(messageId, "원글이 필요합니다");
        Guard.required(userId, "원글을 쓴 사람이 필요합니다");
        Guard.required(at, "원글의 시각이 필요합니다");
    }
}
