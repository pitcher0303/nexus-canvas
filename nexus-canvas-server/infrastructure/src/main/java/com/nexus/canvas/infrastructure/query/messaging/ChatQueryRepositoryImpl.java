package com.nexus.canvas.infrastructure.query.messaging;

import com.nexus.canvas.application.file.FileView;
import com.nexus.canvas.application.messaging.query.ChannelView;
import com.nexus.canvas.application.messaging.query.ChatQueryRepository;
import com.nexus.canvas.application.messaging.query.MessageCursor;
import com.nexus.canvas.application.messaging.query.MessageView;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.file.QStoredFile;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelId;
import com.nexus.canvas.domain.messaging.ChannelType;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.messaging.MessageKind;
import com.nexus.canvas.domain.messaging.QChannel;
import com.nexus.canvas.domain.messaging.QChannelMember;
import com.nexus.canvas.domain.messaging.QMessage;
import com.nexus.canvas.domain.messaging.QMessageFile;
import com.nexus.canvas.domain.messaging.QMessageLink;
import com.nexus.canvas.domain.messaging.SharedFrom;
import com.nexus.canvas.domain.messaging.SystemMessageType;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.QNode;
import com.nexus.canvas.infrastructure.query.file.FileRow;
import com.querydsl.core.BooleanBuilder;
import com.querydsl.core.group.GroupBy;
import com.querydsl.core.types.ConstructorExpression;
import com.querydsl.core.types.Projections;
import com.querydsl.core.types.dsl.Expressions;
import com.querydsl.core.types.dsl.NumberExpression;
import com.querydsl.jpa.JPAExpressions;
import com.querydsl.jpa.impl.JPAQueryFactory;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.data.domain.SliceImpl;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@AllArgsConstructor
@Repository
public class ChatQueryRepositoryImpl implements ChatQueryRepository {
    private static final QMessage message = QMessage.message;

    private final JPAQueryFactory queryFactory;

    @Override
    public List<ChannelView> findChannels(UserId me) {
        return loadChannels(me, null);
    }

    @Override
    public Optional<ChannelView> findChannel(ChannelId id, UserId me) {
        return loadChannels(me, id).stream().findFirst();
    }

    @Override
    public Optional<MessageView> findMessage(MessageId id) {
        List<MessageRow> rows = queryFactory.select(messageRow())
                .from(message)
                .where(message.id.value.eq(id.value()))
                .fetch();
        return assemble(rows).stream().findFirst();
    }

    /// `only`가 있으면 그 방만 읽는다. 내가 멤버가 아닌 방은 `only`로도 나오지 않는다.
    private List<ChannelView> loadChannels(UserId me, ChannelId only) {
        QChannel channel = QChannel.channel;
        QChannelMember mine = QChannelMember.channelMember;
        QNode node = QNode.node;

        List<ChannelRow> rows = queryFactory
                .select(Projections.constructor(ChannelRow.class,
                        channel.id, channel.type, channel.spaceId, channel.name, channel.nodeId, channel.closed,
                        node.title, mine.unreadCount, mine.muted, mine.hidden))
                .from(mine)
                .join(channel).on(channel.id.value.eq(mine.channelId.value))
                .leftJoin(node).on(node.id.value.eq(channel.nodeId.value))
                .where(mine.userId.value.eq(me.value()),
                        only == null ? null : channel.id.value.eq(only.value()),
                        channel.type.ne(ChannelType.THREAD)
                                .or(node.id.value.isNotNull().and(node.deletedAt.isNull())))
                .fetch();
        Map<ChannelId, List<UserId>> members = membersOf(rows.stream().map(row -> row.id().value()).toList());

        return rows.stream()
                .map(row -> new ChannelView(
                        row.id(), row.type(), row.spaceId(),
                        row.type() == ChannelType.THREAD ? row.nodeTitle() : row.name(),
                        row.nodeId(),
                        Boolean.TRUE.equals(row.closed()),
                        members.getOrDefault(row.id(), List.of()),
                        row.unread() == null ? 0 : row.unread(),
                        Boolean.TRUE.equals(row.muted()),
                        Boolean.TRUE.equals(row.hidden())))
                .toList();
    }

    public record ChannelRow(ChannelId id, ChannelType type, SpaceId spaceId, String name, NodeId nodeId,
                              Boolean closed, String nodeTitle, Integer unread, Boolean muted, Boolean hidden) {
    }

    @Override
    public Slice<MessageView> findMessages(ChannelId channelId, MessageCursor before, int size) {
        Guard.check(size > 0, "페이지 크기는 1 이상이어야 합니다");
        BooleanBuilder where = new BooleanBuilder(message.channelId.value.eq(channelId.value()));
        if (before != null) {
            where.and(message.at.lt(before.at())
                    .or(message.at.eq(before.at()).and(message.id.value.lt(before.id().value()))));
        }
        List<MessageRow> rows = queryFactory.select(messageRow())
                .from(message)
                .where(where)
                .orderBy(message.at.desc(), message.id.value.desc())
                .limit(size + 1L)
                .fetch();
        boolean hasNext = rows.size() > size;
        List<MessageView> views = new ArrayList<>(assemble(hasNext ? rows.subList(0, size) : rows));
        Collections.reverse(views);
        return new SliceImpl<>(views, PageRequest.of(0, size), hasNext);
    }

    @Override
    public List<MessageView> searchMessages(UserId me, String keyword, int limit) {
        if (keyword == null || keyword.isBlank() || limit <= 0) {
            return List.of();
        }
        QChannelMember mine = QChannelMember.channelMember;
        String pattern = "%" + escapeLike(keyword.trim().toLowerCase(Locale.ROOT)) + "%";
        List<MessageRow> rows = queryFactory.select(messageRow())
                .from(message)
                .where(message.channelId.value.in(JPAExpressions.select(mine.channelId.value).from(mine)
                                .where(mine.userId.value.eq(me.value()))),
                        message.deletedAt.isNull(),
                        // 시스템 메시지("…님이 들어왔습니다" 등)는 검색에서 뺀다
                        message.kind.eq(MessageKind.USER),
                        message.body.lower().like(pattern, '\\'))
                .orderBy(message.at.desc(), message.id.value.desc())
                .limit(limit)
                .fetch();
        return assemble(rows);
    }

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private Map<ChannelId, List<UserId>> membersOf(List<String> channelIds) {
        if (channelIds.isEmpty()) {
            return Map.of();
        }
        QChannelMember member = new QChannelMember("allMembers");
        return queryFactory.from(member)
                .where(member.channelId.value.in(channelIds))
                .transform(GroupBy.groupBy(member.channelId).as(GroupBy.list(member.userId)));
    }

    public record MessageRow(MessageId id, ChannelId channelId, UserId authorId, MessageKind kind,
                              SystemMessageType systemType, Instant at, String body,
                              MessageId replyTo, NodeId fromThreadNodeId, Instant deletedAt,
                              SharedFrom sharedFrom) {
    }

    private ConstructorExpression<MessageRow> messageRow() {
        return Projections.constructor(MessageRow.class,
                message.id, message.channelId, message.authorId, message.kind, message.systemType,
                message.at, message.body,
                message.replyTo, message.fromThreadNodeId, message.deletedAt, message.sharedFrom);
    }

    /// 메시지 줄에 파일·연결·읽은 수·원글 삭제 여부를 붙여 View로 만든다. 같은 순서(rows 순서)로 돌려준다.
    private List<MessageView> assemble(List<MessageRow> rows) {
        if (rows.isEmpty()) {
            return List.of();
        }
        List<String> ids = rows.stream().map(row -> row.id().value()).toList();
        List<String> channelIds = rows.stream().map(row -> row.channelId().value()).distinct().toList();
        Map<MessageId, List<FileId>> fileIdsByMessage = fileIdsOf(ids);
        Map<FileId, FileView> files = filesOf(fileIdsByMessage);
        Map<MessageId, List<NodeId>> links = linksOf(ids);
        Map<ChannelId, List<Instant>> reads = lastReadsOf(channelIds);
        Set<String> aliveReferences = aliveMessageIdsOf(referencedMessageIds(rows));

        return rows.stream().map(row -> {
            boolean deleted = row.deletedAt() != null;
            List<FileView> messageFiles = deleted ? List.of() : fileIdsByMessage
                    .getOrDefault(row.id(), List.of()).stream()
                    .map(files::get)
                    .filter(Objects::nonNull)
                    .toList();
            int readBy = (int) reads.getOrDefault(row.channelId(), List.of()).stream()
                    .filter(lastRead -> !lastRead.isBefore(row.at())).count();
            boolean replyToDeleted = row.replyTo() != null && !aliveReferences.contains(row.replyTo().value());
            boolean sharedFromDeleted = row.sharedFrom() != null
                    && !aliveReferences.contains(row.sharedFrom().messageId().value());
            return new MessageView(
                    row.id(), row.channelId(), row.authorId(), row.kind(), row.systemType(), row.at(),
                    deleted ? "" : row.body(),
                    messageFiles,
                    row.replyTo(), replyToDeleted,
                    row.fromThreadNodeId(),
                    row.sharedFrom(), sharedFromDeleted,
                    deleted ? List.of() : links.getOrDefault(row.id(), List.of()),
                    readBy,
                    deleted);
        }).toList();
    }

    private Set<String> referencedMessageIds(List<MessageRow> rows) {
        Set<String> referenced = new HashSet<>();
        for (MessageRow row : rows) {
            if (row.replyTo() != null) {
                referenced.add(row.replyTo().value());
            }
            if (row.sharedFrom() != null) {
                referenced.add(row.sharedFrom().messageId().value());
            }
        }
        return referenced;
    }

    /// 참조된 원글 중 삭제되지 않고 살아 있는 메시지 ID 집합. 여기 없으면 삭제된 원글로 본다.
    private Set<String> aliveMessageIdsOf(Set<String> referencedIds) {
        if (referencedIds.isEmpty()) {
            return Set.of();
        }
        QMessage origin = new QMessage("originMessage");
        return new HashSet<>(queryFactory.select(origin.id.value)
                .from(origin)
                .where(origin.id.value.in(referencedIds), origin.deletedAt.isNull())
                .fetch());
    }

    /// 메시지별 파일 ID (붙인 순서)
    private Map<MessageId, List<FileId>> fileIdsOf(List<String> messageIds) {
        QMessageFile messageFile = QMessageFile.messageFile;
        NumberExpression<Integer> position = Expressions.numberTemplate(Integer.class, "index({0})", messageFile);
        return queryFactory.from(message)
                .join(message.files, messageFile)
                .where(message.id.value.in(messageIds))
                .orderBy(message.id.value.asc(), position.asc())
                .transform(GroupBy.groupBy(message.id).as(GroupBy.list(messageFile.fileId)));
    }

    private Map<FileId, FileView> filesOf(Map<MessageId, List<FileId>> fileIdsByMessage) {
        List<String> fileIds = fileIdsByMessage.values().stream()
                .flatMap(List::stream).map(FileId::value).distinct().toList();
        if (fileIds.isEmpty()) {
            return Map.of();
        }
        QStoredFile file = QStoredFile.storedFile;
        return queryFactory.select(FileRow.projection(file))
                .from(file)
                .where(file.id.value.in(fileIds))
                .fetch().stream()
                .collect(Collectors.toMap(FileRow::id, FileRow::toView));
    }

    private Map<MessageId, List<NodeId>> linksOf(List<String> messageIds) {
        QMessageLink link = QMessageLink.messageLink;
        return queryFactory.from(message)
                .join(message.links, link)
                .where(message.id.value.in(messageIds))
                .transform(GroupBy.groupBy(message.id).as(GroupBy.list(link.nodeId)));
    }

    /// 방마다 멤버들의 마지막 읽은 시각 (읽은 적 없는 멤버는 뺀다). readBy 계산에 쓴다.
    private Map<ChannelId, List<Instant>> lastReadsOf(List<String> channelIds) {
        QChannelMember member = new QChannelMember("readers");
        return queryFactory.from(member)
                .where(member.channelId.value.in(channelIds), member.lastReadAt.isNotNull())
                .transform(GroupBy.groupBy(member.channelId).as(GroupBy.list(member.lastReadAt)));
    }
}
