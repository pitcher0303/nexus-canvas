package com.nexus.canvas.infrastructure.query.work;

import com.nexus.canvas.application.work.query.ActivityView;
import com.nexus.canvas.application.work.query.NodeDetailQueryRepository;
import com.nexus.canvas.application.work.query.NodeFileCount;
import com.nexus.canvas.application.work.query.NodeFileView;
import com.nexus.canvas.domain.file.QStoredFile;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.*;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.*;
import com.nexus.canvas.infrastructure.query.file.FileRow;
import com.querydsl.core.types.Projections;
import com.querydsl.core.types.dsl.BooleanExpression;
import com.querydsl.jpa.JPAExpressions;
import com.querydsl.jpa.impl.JPAQueryFactory;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.*;

@AllArgsConstructor
@Repository
public class NodeDetailQueryRepositoryImpl implements NodeDetailQueryRepository {
    private static final QNodeAttachment attachment = QNodeAttachment.nodeAttachment;
    private static final QMessageNodeRef ref = QMessageNodeRef.messageNodeRef;
    private static final QMessage message = QMessage.message;
    private static final QMessageFile messageFile = QMessageFile.messageFile;
    private static final QStoredFile file = QStoredFile.storedFile;
    private static final QChannelMember viewerMember = QChannelMember.channelMember;
    private static final QNodeFileHidden hidden = QNodeFileHidden.nodeFileHidden;

    private final JPAQueryFactory queryFactory;

    @Override
    public List<ActivityView> findActivities(NodeId nodeId, UserId viewer) {
        QNodeActivity activity = QNodeActivity.nodeActivity;
        List<ActivityView> result = new ArrayList<>();

        queryFactory.selectFrom(activity)
                .where(activity.nodeId.value.eq(nodeId.value()))
                .fetch()
                .forEach(row -> result.add(new ActivityView(row.getId().value(), nodeId,
                        row.getActorId(), row.getAt(),
                        row.getKind() == ActivityKind.COMMENT ? ActivityView.Type.COMMENT : ActivityView.Type.SYSTEM,
                        row.getText(), null, null, null)));

        // 대화 항목: 내가 속한 방의 삭제되지 않은 메시지. 같은 메시지는 한 줄로 합치고 ORIGIN > LINK > MENTION > THREAD.
        Map<MessageId, ChatRow> chat = new HashMap<>();
        queryFactory.select(Projections.constructor(ChatRow.class,
                        message.id, message.channelId, message.authorId, message.at, message.body, ref.kind))
                .from(ref)
                .join(message).on(message.id.value.eq(ref.messageId.value))
                .join(viewerMember).on(viewerMember.channelId.value.eq(ref.channelId.value)
                        .and(viewerMember.userId.value.eq(viewer.value())))
                .where(ref.nodeId.value.eq(nodeId.value()),
                        ref.kind.in(NodeRefKind.ORIGIN, NodeRefKind.LINK, NodeRefKind.MENTION, NodeRefKind.THREAD),
                        message.deletedAt.isNull())
                .fetch()
                .forEach(row -> chat.merge(row.id(), row, (old, added) -> rank(added.how()) < rank(old.how()) ? added : old));

        QNode node = QNode.node;
        OriginRow origin = queryFactory.select(Projections.constructor(OriginRow.class,
                        message.id, message.channelId, message.authorId, message.at, message.body))
                .from(node)
                .join(message).on(message.id.value.eq(node.originMessageId.value))
                .join(viewerMember).on(viewerMember.channelId.value.eq(message.channelId.value)
                        .and(viewerMember.userId.value.eq(viewer.value())))
                .where(node.id.value.eq(nodeId.value()),
                        node.originMessageId.value.isNotNull(),
                        message.deletedAt.isNull())
                .fetchOne();
        if (origin != null) {
            ChatRow originChat = new ChatRow(origin.id(), origin.channelId(), origin.authorId(),
                    origin.at(), origin.body(), NodeRefKind.ORIGIN);
            chat.merge(origin.id(), originChat, (old, added) -> rank(added.how()) < rank(old.how()) ? added : old);
        }

        chat.values().forEach(row -> result.add(new ActivityView(row.id().value(), nodeId, row.authorId(),
                row.at(), ActivityView.Type.CHAT, row.body(), row.id(), row.channelId(), row.how())));
        result.sort(Comparator.comparing(ActivityView::at).reversed());
        return result;
    }

    public record ChatRow(MessageId id, ChannelId channelId, UserId authorId, Instant at, String body,
                           NodeRefKind how) {
    }

    public record OriginRow(MessageId id, ChannelId channelId, UserId authorId, Instant at, String body) {
    }

    private static int rank(NodeRefKind how) {
        return switch (how) {
            case ORIGIN -> 0;
            case LINK -> 1;
            case MENTION -> 2;
            case THREAD -> 3;
            default -> 4;
        };
    }

    @Override
    public List<NodeFileView> findFiles(NodeId nodeId, UserId viewer) {
        List<NodeFileView> result = new ArrayList<>();

        queryFactory.select(Projections.constructor(DirectFileRow.class,
                        FileRow.projection(file), attachment.uploaderId, attachment.at))
                .from(attachment)
                .join(file).on(file.id.value.eq(attachment.fileId.value))
                .where(attachment.nodeId.value.eq(nodeId.value()))
                .fetch()
                .forEach(row -> result.add(new NodeFileView(row.file().toView(), row.uploaderId(), row.at(),
                        NodeFileView.Source.NODE, null, null)));

        queryFactory.select(Projections.constructor(ChatFileRow.class,
                        FileRow.projection(file), file.uploaderId, message.at, message.id, message.channelId))
                .from(ref)
                .join(message).on(message.id.value.eq(ref.messageId.value))
                .join(message.files, messageFile)
                .join(file).on(file.id.value.eq(messageFile.fileId.value))
                .join(viewerMember).on(viewerMember.channelId.value.eq(ref.channelId.value)
                        .and(viewerMember.userId.value.eq(viewer.value())))
                .where(ref.nodeId.value.eq(nodeId.value()),
                        ref.kind.eq(NodeRefKind.ATTACH),
                        message.deletedAt.isNull(),
                        notHidden())
                .fetch()
                .forEach(row -> result.add(new NodeFileView(row.file().toView(), row.uploaderId(), row.at(),
                        NodeFileView.Source.CHAT, row.messageId(), row.channelId())));

        result.sort(Comparator.comparing(NodeFileView::at).reversed());
        return result;
    }

    public record DirectFileRow(FileRow file, UserId uploaderId, Instant at) {
    }

    public record ChatFileRow(FileRow file, UserId uploaderId, Instant at, MessageId messageId,
                               ChannelId channelId) {
    }

    @Override
    public List<NodeFileCount> countFiles(SpaceId spaceId, UserId viewer) {
        QNode node = QNode.node;
        Map<NodeId, Long> counts = new HashMap<>();

        queryFactory.select(Projections.constructor(NodeFileCount.class, attachment.nodeId, attachment.count()))
                .from(attachment)
                .join(node).on(node.id.value.eq(attachment.nodeId.value))
                .join(file).on(file.id.value.eq(attachment.fileId.value))
                .where(node.spaceId.value.eq(spaceId.value()), node.deletedAt.isNull())
                .groupBy(attachment.nodeId)
                .fetch()
                .forEach(row -> counts.merge(row.nodeId(), row.count(), Long::sum));

        queryFactory.select(Projections.constructor(NodeFileCount.class, ref.nodeId, messageFile.count()))
                .from(ref)
                .join(node).on(node.id.value.eq(ref.nodeId.value))
                .join(message).on(message.id.value.eq(ref.messageId.value))
                .join(message.files, messageFile)
                .join(file).on(file.id.value.eq(messageFile.fileId.value))
                .join(viewerMember).on(viewerMember.channelId.value.eq(ref.channelId.value)
                        .and(viewerMember.userId.value.eq(viewer.value())))
                .where(node.spaceId.value.eq(spaceId.value()),
                        node.deletedAt.isNull(),
                        ref.kind.eq(NodeRefKind.ATTACH),
                        message.deletedAt.isNull(),
                        notHidden())
                .groupBy(ref.nodeId)
                .fetch()
                .forEach(row -> counts.merge(row.nodeId(), row.count(), Long::sum));

        return counts.entrySet().stream()
                .filter(entry -> entry.getValue() > 0)
                .map(entry -> new NodeFileCount(entry.getKey(), entry.getValue()))
                .toList();
    }

    /// 그 노드(ref의 노드)에서 숨긴 (메시지, 파일)이 아닌 것.
    private BooleanExpression notHidden() {
        return JPAExpressions.selectOne().from(hidden)
                .where(hidden.nodeId.value.eq(ref.nodeId.value),
                        hidden.messageId.value.eq(message.id.value),
                        hidden.fileId.value.eq(file.id.value))
                .notExists();
    }
}
