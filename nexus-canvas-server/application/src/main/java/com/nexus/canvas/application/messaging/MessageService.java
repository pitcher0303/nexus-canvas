package com.nexus.canvas.application.messaging;

import com.nexus.canvas.application.messaging.ChatAccess.Joined;
import com.nexus.canvas.application.messaging.query.ChatQueryRepository;
import com.nexus.canvas.application.messaging.query.MessageCursor;
import com.nexus.canvas.application.messaging.query.MessageView;
import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.file.StoredFile;
import com.nexus.canvas.domain.file.StoredFileRepository;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import com.nexus.canvas.domain.messaging.Message;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.messaging.MessageRepository;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 메시지 유스케이스: 보내기, 목록(커서), 삭제, 다른 방에 공유, 노드 연결, 검색.
/// 방 멤버만 읽고 쓴다 (아니면 403). 쓰기는 보관된 스페이스·삭제된 노드의 스레드·닫힌 스레드를 막는다.
///
/// 안 읽은 수는 메시지를 저장한 **마지막에** 원자 갱신(`incrementUnreadExcept`)으로 올린다. 그 갱신은 영속성
/// 컨텍스트를 비우므로(`clearAutomatically`) 그 뒤에는 엔티티를 고치지 않는다.
@Service
@Transactional
@RequiredArgsConstructor
public class MessageService {
    static final int DEFAULT_PAGE_SIZE = 50;
    static final int MAX_PAGE_SIZE = 100;
    static final int MAX_SEARCH = 50;

    private final MessageRepository messageRepository;
    private final ChannelMemberRepository channelMemberRepository;
    private final StoredFileRepository storedFileRepository;
    private final NodeRepository nodeRepository;
    private final ChatQueryRepository chatQueryRepository;
    private final ChatAccess access;
    private final SpaceAccess spaceAccess;
    private final Clock clock;

    /// `alsoTo`(방 ID)는 스레드에서 보낸 글을 그 방에도 같은 글로 한 번 더 남긴다 (`fromThreadNodeId`가 붙는다).
    public record PostMessage(String text, MessageId replyTo, ChannelId alsoTo, List<FileId> fileIds) {
    }

    public MessageView post(UserId me, ChannelId channelId, PostMessage command) {
        Joined joined = access.requireMember(channelId, me);
        Channel channel = joined.channel();
        access.requireWritable(channel);
        List<FileId> files = command.fileIds() == null ? List.of() : command.fileIds();
        requireOwnFiles(me, files);
        if (command.replyTo() != null) {
            Message original = messageRepository.findById(command.replyTo())
                    .orElseThrow(() -> new DomainException.Invalid("답장할 메시지를 찾을 수 없습니다"));
            Guard.check(original.getChannelId().equals(channelId), "같은 대화방의 메시지에만 답장할 수 있습니다");
        }
        Instant now = clock.instant();

        Message message = messageRepository.save(
                Message.post(channel, me, command.text(), files, command.replyTo(), null, now));
        Message also = null;
        if (command.alsoTo() != null) {
            Guard.check(channel.isThread(), "스레드에서만 다른 방에 같이 보낼 수 있습니다");
            Joined target = access.requireMember(command.alsoTo(), me);
            access.requireWritable(target.channel());
            also = messageRepository.save(
                    Message.post(target.channel(), me, command.text(), files, null, channel.getNodeId(), now));
        }
        if (channel.isThread()) {
            joined.me().markParticipated();
            channelMemberRepository.save(joined.me());
        }
        channelMemberRepository.incrementUnreadExcept(channelId, me);
        if (also != null) {
            channelMemberRepository.incrementUnreadExcept(also.getChannelId(), me);
        }
        return view(message.getId());
    }

    /// 방의 메시지를 최신부터 `size`개 (기본 50, 최대 100). `before`가 있으면 그 메시지보다 오래된 것만.
    /// 한 쪽 안은 오래된 순이다. `hasNext`가 true면 더 오래된 것이 있다.
    @Transactional(readOnly = true)
    public Slice<MessageView> messages(UserId me, ChannelId channelId, MessageId before, Integer size) {
        access.requireMember(channelId, me);
        int pageSize = size == null ? DEFAULT_PAGE_SIZE : Math.max(1, Math.min(size, MAX_PAGE_SIZE));
        MessageCursor cursor = null;
        if (before != null) {
            Message anchor = messageRepository.findById(before)
                    .filter(message -> message.getChannelId().equals(channelId))
                    .orElseThrow(() -> new DomainException.Invalid("기준 메시지를 찾을 수 없습니다"));
            cursor = new MessageCursor(anchor.getAt(), anchor.getId());
        }
        return chatQueryRepository.findMessages(channelId, cursor, pageSize);
    }

    /// 내 메시지만 지운다 (아니면 403). 삭제된 메시지는 목록에 "삭제된 메시지"로 남는다.
    public void delete(UserId me, MessageId id) {
        Message message = load(id);
        message.delete(me, clock.instant());
        messageRepository.save(message);
    }

    /// 다른 방에 공유한다. 원글은 그대로 두고 `to` 방에 새 메시지가 생긴다. 원래 방과 `to` 방 모두 내가 멤버여야 한다.
    public MessageView share(UserId me, MessageId id, ChannelId to) {
        Message source = load(id);
        access.requireMember(source.getChannelId(), me);
        Joined target = access.requireMember(to, me);
        access.requireWritable(target.channel());

        Message copy = messageRepository.save(source.shareTo(target.channel(), me, clock.instant()));
        channelMemberRepository.incrementUnreadExcept(to, me);
        return view(copy.getId());
    }

    /// 메시지를 기존 노드에 연결한다 (통째로 교체, 빈 목록이면 모두 해제). 노드마다 그 스페이스의 멤버여야 한다.
    public List<NodeId> replaceLinks(UserId me, MessageId id, Collection<NodeId> nodeIds) {
        Message message = load(id);
        access.requireMember(message.getChannelId(), me);
        Set<NodeId> distinct = new LinkedHashSet<>(nodeIds == null ? List.of() : nodeIds);
        for (NodeId nodeId : distinct) {
            Node node = nodeRepository.findById(nodeId)
                    .orElseThrow(() -> new DomainException.Invalid("연결할 노드를 찾을 수 없습니다"));
            spaceAccess.requireMember(node.getSpaceId(), me);
        }
        message.replaceLinks(distinct, me, clock.instant());
        return messageRepository.save(message).getLinkedNodeIds();
    }

    /// 내가 속한 방에서 본문에 `keyword`가 들어간 메시지 (최신순, 기본 20개·최대 50개)
    @Transactional(readOnly = true)
    public List<MessageView> search(UserId me, String keyword, Integer limit) {
        int max = limit == null ? 20 : Math.max(1, Math.min(limit, MAX_SEARCH));
        return chatQueryRepository.searchMessages(me, keyword, max);
    }

    private Message load(MessageId id) {
        return messageRepository.findById(id)
                .orElseThrow(() -> new DomainException.NotFound("메시지를 찾을 수 없습니다"));
    }

    private MessageView view(MessageId id) {
        return chatQueryRepository.findMessage(id)
                .orElseThrow(() -> new DomainException.NotFound("메시지를 찾을 수 없습니다"));
    }

    /// 붙일 파일은 있어야 하고 내가 올린 것이어야 한다 (남이 올린 파일을 끌어다 붙이지 못하게).
    private void requireOwnFiles(UserId me, List<FileId> fileIds) {
        if (fileIds.isEmpty()) {
            return;
        }
        List<StoredFile> found = storedFileRepository.findAllByIds(fileIds);
        Guard.check(found.size() == fileIds.stream().distinct().count(), "없는 파일이 있습니다");
        if (found.stream().anyMatch(file -> !file.getUploaderId().equals(me))) {
            throw new DomainException.Forbidden("내가 올린 파일만 붙일 수 있습니다");
        }
    }
}
