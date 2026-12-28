package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 메시지가 멘션한 사용자 색인 (읽기 모델). 본문의 `@[이름](id)`에서 뽑아
/// 메시지를 쓸 때 만들고 지우면 뺀다 (`MessageIndexListener`).
@Entity
@Table(name = "message_mentions",
        uniqueConstraints = @UniqueConstraint(columnNames = {"message_id", "user_id"}))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MessageMention {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "message_id", nullable = false))
    private MessageId messageId;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "user_id", nullable = false))
    private UserId userId;

    public static MessageMention of(MessageId messageId, UserId userId) {
        MessageMention mention = new MessageMention();
        mention.messageId = Guard.required(messageId, "메시지가 필요합니다");
        mention.userId = Guard.required(userId, "사용자가 필요합니다");
        return mention;
    }
}
