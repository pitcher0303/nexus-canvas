package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.DynamicUpdate;
import org.springframework.data.domain.AbstractAggregateRoot;

/// 대화방의 멤버 한 명 (애그리거트 루트). 방과 사용자마다 한 행이고, 그 사람의 값을 가진다:
/// 안 읽은 수, 읽음 위치, 숨김, 알림 끔, 스레드에 쓴 적이 있는지.
///
/// - 안 읽은 수는 메시지가 올 때마다 모든 멤버에서 오르므로 엔티티가 아니라 저장소의 원자 갱신으로
///   올리고 0으로 만든다 (`incrementUnreadExcept`, `markRead`). 이 엔티티를 고쳐 저장할 때는
///   바뀐 컬럼만 쓴다(@DynamicUpdate). 그래야 다른 요청이 올린 안 읽은 수를 덮어쓰지 않는다.
/// - 들어오고 나가는 일은 이벤트로 기록해 시스템 메시지로 남긴다. 스페이스를 따라 맞추는 일은
///   남기지 않는다 ([#join]의 announce).
@Entity
@DynamicUpdate
@Table(name = "channel_members",
        uniqueConstraints = @UniqueConstraint(columnNames = {"channel_id", "user_id"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ChannelMember extends AbstractAggregateRoot<ChannelMember> {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private ChannelMemberId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "channel_id", nullable = false))
    private ChannelId channelId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "user_id", nullable = false))
    private UserId userId;

    private boolean muted;

    private boolean hidden;

    /// 스레드에 한 번이라도 썼는가 (스레드 알림 대상을 빨리 찾으려고)
    private boolean participated;

    @Column(nullable = false)
    private int unreadCount;

    /// 마지막으로 읽은 시각. readBy(이 메시지를 읽은 사람 수) 계산에 쓴다
    private Instant lastReadAt;

    @Column(nullable = false)
    private Instant joinedAt;

    /// 방에 들어온다. announce가 true면 "들어왔습니다" 시스템 메시지를 남긴다.
    /// actor는 넣은 사람이다 (스스로 들어오면 자기 자신).
    public static ChannelMember join(ChannelId channelId, UserId userId, UserId actor, Instant at,
                                     boolean announce) {
        ChannelMember member = new ChannelMember();
        member.id = ChannelMemberId.generate();
        member.channelId = Guard.required(channelId, "대화방이 필요합니다");
        member.userId = Guard.required(userId, "사용자가 필요합니다");
        member.joinedAt = Guard.required(at, "시각이 필요합니다");
        if (announce) {
            member.registerEvent(new ChannelEvent.MemberJoined(channelId, userId,
                    Guard.required(actor, "실행한 사용자가 필요합니다"), at));
        }
        return member;
    }

    /// 방에서 나간다(또는 뺀다). 이 객체를 지우는 것(저장소 delete)은 서비스가 하고, 지울 때 이벤트가 발행된다.
    /// announce가 false면 시스템 메시지를 남기지 않는다 (스페이스에서 빠져 따라 나가는 경우).
    public void leave(UserId actor, Instant at, boolean announce) {
        if (announce) {
            registerEvent(new ChannelEvent.MemberLeft(channelId, userId,
                    Guard.required(actor, "실행한 사용자가 필요합니다"), at));
        }
    }

    public void mute(boolean muted) {
        this.muted = muted;
    }

    /// 내 목록에서 숨기거나 다시 보인다. 숨겨도 방에 남고 메시지는 계속 쌓인다.
    public void hide(boolean hidden) {
        this.hidden = hidden;
    }

    public void markParticipated() {
        this.participated = true;
    }
}
