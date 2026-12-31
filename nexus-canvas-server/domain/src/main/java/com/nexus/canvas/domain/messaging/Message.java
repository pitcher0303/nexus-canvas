package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.Markdown;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.work.NodeId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.data.domain.AbstractAggregateRoot;

/// 메시지 (애그리거트 루트). 수가 많으므로 Channel과 다른 애그리거트다.
///
/// - 글과 파일이 둘 다 없으면 400. 닫힌 스레드에는 쓸 수 없다(409, [Channel#requirePostable]).
/// - 작성자가 null이면 시스템 메시지다. 시스템 메시지는 공유·삭제할 수 없다.
/// - 삭제는 소프트 삭제이고 본인만 한다(403). 삭제된 메시지는 목록에 "삭제된 메시지"로 남고
///   본문·파일은 응답에서 뺀다. 이 메시지를 가리키는 답장·공유도 "삭제된 메시지"로 보인다.
/// - readBy는 저장하지 않는다. 방 멤버의 lastReadAt으로 계산한다.
/// - 방 멤버인지는 서비스가 확인한다.
/// - 이벤트(Posted, Deleted, LinksReplaced)를 기록하고 저장할 때 Spring Data가 발행한다.
@Entity
@Table(name = "messages")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Message extends AbstractAggregateRoot<Message> {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private MessageId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "channel_id", nullable = false))
    private ChannelId channelId;

    /// 쓴 사람. 시스템 메시지면 그 일을 한 사람 (예전 시스템 메시지는 null일 수 있다)
    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "author_id"))
    private UserId authorId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private MessageKind kind;

    /// 시스템 메시지의 세부 종류 (사람이 쓴 글이면 null)
    @Enumerated(EnumType.STRING)
    @Column(name = "system_type", length = 32)
    private SystemMessageType systemType;

    @Column(name = "created_at", nullable = false)
    private Instant at;

    @Column(columnDefinition = "text", nullable = false)
    private String body;

    @Getter(AccessLevel.NONE)
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "message_id", nullable = false)
    @OrderColumn(name = "position")
    private final List<MessageFile> files = new ArrayList<>();

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "reply_to_id"))
    private MessageId replyTo;

    /// 스레드에서 채널로 같이 보낸 글(alsoTo)이면 그 스레드의 노드
    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "from_thread_node_id"))
    private NodeId fromThreadNodeId;

    /// 공유한 메시지면 원글 정보
    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "channelId.value", column = @Column(name = "shared_channel_id")),
            @AttributeOverride(name = "messageId.value", column = @Column(name = "shared_message_id")),
            @AttributeOverride(name = "userId.value", column = @Column(name = "shared_user_id")),
            @AttributeOverride(name = "at", column = @Column(name = "shared_at"))})
    private SharedFrom sharedFrom;

    @Getter(AccessLevel.NONE)
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "message_id", nullable = false)
    private final List<MessageLink> links = new ArrayList<>();

    private Instant deletedAt;

    public List<FileId> getFiles() {
        return files.stream().map(MessageFile::getFileId).toList();
    }

    /// "기존 노드에 연결"로 붙은 노드
    public List<NodeId> getLinkedNodeIds() {
        return links.stream().map(MessageLink::getNodeId).toList();
    }

    public Markdown markdown() {
        return new Markdown(body);
    }

    public boolean isSystem() {
        return kind == MessageKind.SYSTEM;
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }

    /// 메시지를 쓴다. 닫힌 스레드면 409. fromThreadNodeId는 스레드 밖의 방에만 붙일 수 있다.
    /// 본문의 멘션·노드 언급을 뽑아 Posted 이벤트에 담는다.
    public static Message post(Channel channel, UserId author, String body, List<FileId> files,
                               MessageId replyTo, NodeId fromThreadNodeId, Instant at) {
        Guard.required(channel, "대화방이 필요합니다");
        Guard.required(author, "작성자가 필요합니다");
        channel.requirePostable();
        Guard.check(fromThreadNodeId == null || !channel.isThread(),
                "스레드 밖의 대화방에만 스레드에서 같이 보낸 글을 남길 수 있습니다");
        Message message = create(channel.getId(), author, body, files, at);
        message.replyTo = replyTo;
        message.fromThreadNodeId = fromThreadNodeId;
        message.registerPosted();
        return message;
    }

    /// 시스템 메시지 (들어옴·나감, 스레드 종료 등). 닫힌 스레드에도 남길 수 있고 이벤트는 기록하지 않는다
    /// (안 읽은 수도 올리지 않는다). actor = 그 일을 한 사람 (작성자로 남는다).
    public static Message system(Channel channel, SystemMessageType type, UserId actor, String text, Instant at) {
        Guard.required(channel, "대화방이 필요합니다");
        Message message = create(channel.getId(), actor, Guard.text(text, "내용이 필요합니다"), List.of(), at);
        message.kind = MessageKind.SYSTEM;
        message.systemType = Guard.required(type, "시스템 메시지 종류가 필요합니다");
        return message;
    }

    /// 다른 방에 공유한다. 원글은 그대로 두고 target에 새 메시지를 만든다: 보낸 사람 = sharer,
    /// 글·파일 = 원글, replyTo = null. 공유한 것을 다시 공유하면 처음 원글을 가리킨다.
    /// 시스템·삭제된 메시지는 공유할 수 없고(400), 닫힌 스레드로는 공유할 수 없다(409).
    public Message shareTo(Channel target, UserId sharer, Instant at) {
        Guard.required(target, "공유할 대화방이 필요합니다");
        Guard.required(sharer, "공유하는 사람이 필요합니다");
        Guard.check(!isSystem(), "시스템 메시지는 공유할 수 없습니다");
        Guard.check(!isDeleted(), "삭제된 메시지는 공유할 수 없습니다");
        target.requirePostable();
        Message copy = create(target.getId(), sharer, body, getFiles(), at);
        copy.sharedFrom = sharedFrom != null ? sharedFrom : new SharedFrom(channelId, id, authorId, this.at);
        copy.registerPosted();
        return copy;
    }

    /// "기존 노드에 연결"을 통째로 바꾼다 (빈 목록 = 모두 해제). 같으면 아무것도 하지 않는다.
    public void replaceLinks(Collection<NodeId> nodeIds, UserId actor, Instant at) {
        Guard.check(!isDeleted(), "삭제된 메시지는 바꿀 수 없습니다");
        Guard.check(!isSystem(), "시스템 메시지는 노드에 연결할 수 없습니다");
        Set<NodeId> next = new LinkedHashSet<>(nodeIds == null ? List.of() : nodeIds);
        if (next.equals(new LinkedHashSet<>(getLinkedNodeIds()))) {
            return;
        }
        links.clear();
        next.forEach(nodeId -> links.add(new MessageLink(nodeId)));
        registerEvent(new MessageEvent.LinksReplaced(id, channelId, next,
                Guard.required(actor, "실행한 사용자가 필요합니다"), at));
    }

    /// 소프트 삭제. 쓴 사람만 지울 수 있다(403, 시스템 메시지는 지울 수 없다). 이미 지웠으면 아무것도 하지 않는다.
    public void delete(UserId by, Instant at) {
        if (isDeleted()) {
            return;
        }
        // 시스템 메시지는 행동한 사람이 작성자로 남아도 지울 수 없다
        if (isSystem() || authorId == null || !authorId.equals(by)) {
            throw new DomainException.Forbidden("내 메시지만 지울 수 있습니다");
        }
        this.deletedAt = Guard.required(at, "삭제 시각이 필요합니다");
        registerEvent(new MessageEvent.Deleted(id, channelId, by, at));
    }

    private static Message create(ChannelId channelId, UserId author, String body, List<FileId> files, Instant at) {
        List<FileId> distinctFiles = files == null ? List.of() : files.stream().distinct().toList();
        String text = body == null ? "" : body;
        Guard.check(!text.isBlank() || !distinctFiles.isEmpty(), "글이나 파일이 있어야 합니다");
        Message message = new Message();
        message.id = MessageId.generate();
        message.channelId = Guard.required(channelId, "대화방이 필요합니다");
        message.authorId = author;
        message.kind = MessageKind.USER;
        message.at = Guard.required(at, "시각이 필요합니다");
        message.body = text;
        distinctFiles.forEach(fileId -> message.files.add(new MessageFile(fileId)));
        return message;
    }

    private void registerPosted() {
        Markdown markdown = markdown();
        Set<UserId> mentions = new LinkedHashSet<>();
        markdown.mentionedUserIds().forEach(value -> mentions.add(new UserId(value)));
        Set<NodeId> nodeRefs = new LinkedHashSet<>();
        markdown.referencedNodeIds().forEach(value -> nodeRefs.add(new NodeId(value)));
        registerEvent(new MessageEvent.Posted(id, channelId, authorId, mentions, nodeRefs, !files.isEmpty(), at));
    }
}
