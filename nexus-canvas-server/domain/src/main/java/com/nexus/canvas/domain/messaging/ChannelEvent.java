package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.DomainEvent;
import com.nexus.canvas.domain.identity.UserId;
import java.time.Instant;

/// 대화방에서 일어난 일. 애그리거트([Channel], [ChannelMember])가 기록하고 저장·삭제할 때 발행된다.
/// actor는 그 일을 한 사용자다 (들어오고 나가는 일은 넣거나 뺀 사람).
///
/// - MemberJoined, MemberLeft: 시스템 메시지로 남긴다 (`ChannelSystemMessageListener`)
/// - Closed, Reopened: 스레드를 닫거나 다시 열었다. 시스템 메시지로 남긴다
public sealed interface ChannelEvent extends DomainEvent {

    ChannelId channelId();

    UserId actor();

    record MemberJoined(ChannelId channelId, UserId userId, UserId actor, Instant occurredAt)
            implements ChannelEvent {
    }

    record MemberLeft(ChannelId channelId, UserId userId, UserId actor, Instant occurredAt)
            implements ChannelEvent {
    }

    record Closed(ChannelId channelId, UserId actor, Instant occurredAt) implements ChannelEvent {
    }

    record Reopened(ChannelId channelId, UserId actor, Instant occurredAt) implements ChannelEvent {
    }
}
