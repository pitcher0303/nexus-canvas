package com.nexus.canvas.domain.notification;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.data.domain.AbstractAggregateRoot;

/// 알림 한 건 (애그리거트 루트). 받는 사람의 알림함에 쌓인다.
///
/// - 직접 만드는 API가 없다. 다른 컨텍스트의 이벤트를 받는 리스너가 만든다 (받을지 말지는 [NotificationPreference]).
/// - 문장(`text`)은 만들 때의 이름·제목으로 써서 저장한다 (나중에 이름이 바뀌어도 기록은 그대로).
/// - 같은 일로 두 번 만들지 않게 `dedupKey`를 줄 수 있다 (받는 사람마다 유일). 마감 임박처럼 스케줄러가
///   되풀이해서 도는 알림에 쓴다. 없으면 null.
/// - 같은 방 알림 묶기("이서연 외 2건")는 프론트가 한다. 서버는 하나씩 저장한다.
/// - 만들 때 [NotificationCreated] 이벤트를 기록하고 저장할 때 Spring Data가 발행한다.
@Entity
@Table(name = "notifications",
        indexes = @Index(columnList = "recipient_id, created_at"),
        uniqueConstraints = @UniqueConstraint(columnNames = {"recipient_id", "dedup_key"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Notification extends AbstractAggregateRoot<Notification> {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private NotificationId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "recipient_id", nullable = false))
    private UserId recipientId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NotificationType type;

    @Column(nullable = false)
    private String text;

    @Column(name = "created_at", nullable = false)
    private Instant at;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    @Embedded
    private NotificationTarget target;

    @Column(name = "dedup_key")
    private String dedupKey;

    public static Notification of(UserId recipientId, NotificationType type, String text,
                                  NotificationTarget target, Instant at, String dedupKey) {
        Notification notification = new Notification();
        notification.id = NotificationId.generate();
        notification.recipientId = Guard.required(recipientId, "받는 사람이 필요합니다");
        notification.type = Guard.required(type, "알림 종류가 필요합니다");
        notification.text = Guard.text(text, "알림 내용이 필요합니다");
        notification.target = Guard.required(target, "알림 대상이 필요합니다");
        notification.at = Guard.required(at, "시각이 필요합니다");
        notification.dedupKey = dedupKey == null || dedupKey.isBlank() ? null : dedupKey;
        notification.registerEvent(new NotificationCreated(notification.id, notification.recipientId,
                notification.type, notification.at));
        return notification;
    }

    /// 받은 사람이 아니면 403.
    public void requireRecipient(UserId actor) {
        if (!recipientId.equals(actor)) {
            throw new DomainException.Forbidden("내 알림만 다룰 수 있습니다");
        }
    }

    public void markRead() {
        this.read = true;
    }
}
