package com.nexus.canvas.infrastructure.query.file;

import com.nexus.canvas.application.file.FileAccessQueryRepository;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.QChannelMember;
import com.nexus.canvas.domain.messaging.QMessage;
import com.nexus.canvas.domain.messaging.QMessageFile;
import com.nexus.canvas.domain.space.QSpace;
import com.nexus.canvas.domain.space.QSpaceMember;
import com.nexus.canvas.domain.work.QNode;
import com.nexus.canvas.domain.work.QNodeAttachment;
import com.querydsl.jpa.impl.JPAQueryFactory;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

@AllArgsConstructor
@Repository
public class FileAccessQueryRepositoryImpl implements FileAccessQueryRepository {
    private final JPAQueryFactory queryFactory;

    @Override
    public boolean isReadableByAttachment(FileId fileId, UserId viewer) {
        return inMyChannel(fileId, viewer) || inMySpaceNode(fileId, viewer);
    }

    /// 삭제되지 않은 메시지에 붙어 있고 내가 그 방의 멤버이다.
    private boolean inMyChannel(FileId fileId, UserId viewer) {
        QMessage message = QMessage.message;
        QMessageFile messageFile = QMessageFile.messageFile;
        QChannelMember member = QChannelMember.channelMember;
        return queryFactory.selectOne().from(message)
                .join(message.files, messageFile)
                .join(member).on(member.channelId.value.eq(message.channelId.value)
                        .and(member.userId.value.eq(viewer.value())))
                .where(messageFile.fileId.value.eq(fileId.value()), message.deletedAt.isNull())
                .fetchFirst() != null;
    }

    /// 삭제되지 않은 노드에 직접 붙어 있고 내가 그 스페이스의 멤버이다.
    private boolean inMySpaceNode(FileId fileId, UserId viewer) {
        QNodeAttachment attachment = QNodeAttachment.nodeAttachment;
        QNode node = QNode.node;
        QSpace space = QSpace.space;
        QSpaceMember member = QSpaceMember.spaceMember;
        return queryFactory.selectOne().from(attachment)
                .join(node).on(node.id.value.eq(attachment.nodeId.value))
                .join(space).on(space.id.value.eq(node.spaceId.value))
                .join(space.members, member)
                .where(attachment.fileId.value.eq(fileId.value()), node.deletedAt.isNull(),
                        member.userId.value.eq(viewer.value()))
                .fetchFirst() != null;
    }
}
