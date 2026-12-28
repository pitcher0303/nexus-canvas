package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.data.domain.AbstractAggregateRoot;

/// 대화방 (애그리거트 루트). 종류별 규칙은 만드는 정적 메서드가 지킨다.
/// 멤버별 값(안 읽은 수, 읽음 위치, 숨김, 알림 끔)은 [ChannelMember]가 가진다. 자주, 동시에 바뀌기 때문이다.
///
/// - SELF·DM은 멤버를 바꿀 수 없다. DM·SELF는 같은 방이 하나만 있다 (memberKey 유일).
/// - 스페이스 멤버를 따라가는 방(followsSpace: 스레드, `#KEY-general`)의 멤버는 스페이스가 정한다.
/// - 닫힌 스레드에는 메시지를 쓸 수 없다.
/// - 스페이스 보관 여부와 멤버 확인은 서비스가 한다.
@Entity
@Table(name = "channels", uniqueConstraints = {
        @UniqueConstraint(columnNames = "member_key"),
        @UniqueConstraint(columnNames = "node_id")})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Channel extends AbstractAggregateRoot<Channel> {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private ChannelId id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ChannelType type;

    /// CHANNEL·THREAD만
    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "space_id"))
    private SpaceId spaceId;

    /// GROUP·CHANNEL은 필수. THREAD는 저장하지 않는다 (노드 제목에서 만든다)
    private String name;

    /// THREAD만. 노드 하나에 스레드 하나
    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "node_id"))
    private NodeId nodeId;

    private boolean closed;

    /// SELF·DM의 유일 키 (SELF는 사용자, DM은 두 사용자를 정렬해 이은 값). 나머지는 null
    @Column(name = "member_key")
    private String memberKey;

    private boolean followsSpace;

    @Version
    private long version;

    public static String selfKey(UserId user) {
        return "self:" + Guard.required(user, "사용자가 필요합니다").value();
    }

    /// 두 사용자를 정렬해 이은 키. 순서가 달라도 같다.
    public static String dmKey(UserId a, UserId b) {
        Guard.required(a, "사용자가 필요합니다");
        Guard.required(b, "사용자가 필요합니다");
        Guard.check(!a.equals(b), "자기 자신과는 DM을 만들 수 없습니다 (나와의 대화를 쓰세요)");
        return a.value().compareTo(b.value()) <= 0
                ? "dm:" + a.value() + ":" + b.value()
                : "dm:" + b.value() + ":" + a.value();
    }

    public static Channel self(UserId user) {
        Channel channel = create(ChannelType.SELF);
        channel.memberKey = selfKey(user);
        return channel;
    }

    public static Channel dm(UserId a, UserId b) {
        Channel channel = create(ChannelType.DM);
        channel.memberKey = dmKey(a, b);
        return channel;
    }

    public static Channel group(String name) {
        Channel channel = create(ChannelType.GROUP);
        channel.name = Guard.text(name, "대화방 이름이 필요합니다");
        return channel;
    }

    /// 스페이스 안의 채널. followsSpace가 true면 스페이스 멤버 전체를 따라간다 (`#KEY-general`).
    public static Channel spaceChannel(SpaceId spaceId, String name, boolean followsSpace) {
        Channel channel = create(ChannelType.CHANNEL);
        channel.spaceId = Guard.required(spaceId, "스페이스가 필요합니다");
        channel.name = Guard.text(name, "채널 이름이 필요합니다");
        channel.followsSpace = followsSpace;
        return channel;
    }

    /// 노드의 스레드. 스페이스 멤버 전체를 따라가고, closed는 노드 완료 여부와 같게 만든다.
    public static Channel thread(SpaceId spaceId, NodeId nodeId, boolean closed) {
        Channel channel = create(ChannelType.THREAD);
        channel.spaceId = Guard.required(spaceId, "스페이스가 필요합니다");
        channel.nodeId = Guard.required(nodeId, "노드가 필요합니다");
        channel.closed = closed;
        channel.followsSpace = true;
        return channel;
    }

    private static Channel create(ChannelType type) {
        Channel channel = new Channel();
        channel.id = ChannelId.generate();
        channel.type = type;
        return channel;
    }

    public boolean isThread() {
        return type == ChannelType.THREAD;
    }

    /// 이름을 바꾼다. GROUP·CHANNEL만 (아니면 400). 빈 값이면 바꾸지 않는다.
    public void rename(String name) {
        Guard.check(type == ChannelType.GROUP || type == ChannelType.CHANNEL, "이 대화방은 이름을 바꿀 수 없습니다");
        if (name == null || name.isBlank()) {
            return;
        }
        this.name = name.trim();
    }

    /// 스레드를 닫는다. THREAD만 (아니면 400). 이미 닫혔으면 아무것도 하지 않는다.
    public void close(UserId by, Instant at) {
        requireThread();
        if (!closed) {
            this.closed = true;
            registerEvent(new ChannelEvent.Closed(id, Guard.required(by, "실행한 사용자가 필요합니다"), at));
        }
    }

    /// 스레드를 다시 연다. THREAD만 (아니면 400). 이미 열려 있으면 아무것도 하지 않는다.
    public void reopen(UserId by, Instant at) {
        requireThread();
        if (closed) {
            this.closed = false;
            registerEvent(new ChannelEvent.Reopened(id, Guard.required(by, "실행한 사용자가 필요합니다"), at));
        }
    }

    /// 메시지를 쓸 수 있는지. 닫힌 스레드면 409.
    public void requirePostable() {
        if (closed) {
            throw new DomainException.Conflict("종료된 스레드입니다");
        }
    }

    /// 멤버를 직접 바꿀 수 있는지. SELF·DM과 스페이스 멤버를 따라가는 방은 400.
    public void requireMembersChangeable() {
        Guard.check(type != ChannelType.SELF && type != ChannelType.DM, "이 대화방은 멤버를 바꿀 수 없습니다");
        Guard.check(!followsSpace, "스페이스 멤버를 따라가는 대화방입니다");
    }

    private void requireThread() {
        Guard.check(type == ChannelType.THREAD, "스레드만 닫거나 다시 열 수 있습니다");
    }
}
