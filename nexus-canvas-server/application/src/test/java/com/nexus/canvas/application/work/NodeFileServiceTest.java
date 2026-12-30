package com.nexus.canvas.application.work;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.application.work.query.NodeDetailQueryRepository;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.file.StoredFile;
import com.nexus.canvas.domain.file.StoredFileRepository;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.space.SpaceRole;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeAttachment;
import com.nexus.canvas.domain.work.NodeAttachmentRepository;
import com.nexus.canvas.domain.work.NodeDraft;
import com.nexus.canvas.domain.work.NodeFileHiddenRepository;
import com.nexus.canvas.domain.work.NodeGraph;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/// 노드 첨부 서비스: 권한과 "내 파일만 붙인다"를 확인한다 (저장소·조회는 가짜).
class NodeFileServiceTest {
    private final UserId manager = new UserId("u1");
    private final UserId member = new UserId("u2");
    private final UserId outsider = new UserId("u9");

    private final NodeRepository nodes = mock(NodeRepository.class);
    private final NodeAttachmentRepository attachments = mock(NodeAttachmentRepository.class);
    private final StoredFileRepository files = mock(StoredFileRepository.class);
    private Space space;
    private Node node;
    private NodeFileService service;

    @BeforeEach
    void setUp() {
        space = Space.create(new SpaceKey("NX"), "넥서스", "", manager, Instant.EPOCH);
        space.addMember(member, SpaceRole.MEMBER, Instant.EPOCH);
        SpaceRepository spaceRepository = mock(SpaceRepository.class);
        when(spaceRepository.findById(space.getId())).thenReturn(Optional.of(space));
        NodeDraft draft = new NodeDraft(space.getId(), null, "노드", "", space.firstStage().orElseThrow().getId(),
                manager, null, null, null);
        node = NodeGraph.create(space, List.of(), draft, 1, null, manager, Instant.EPOCH).created().getFirst();
        when(nodes.findById(node.getId())).thenReturn(Optional.of(node));

        service = new NodeFileService(nodes, attachments, mock(NodeFileHiddenRepository.class), files,
                mock(NodeDetailQueryRepository.class),
                new SpaceAccess(spaceRepository, mock(UserRepository.class)),
                Clock.fixed(Instant.EPOCH, ZoneOffset.UTC));
    }

    private StoredFile uploadedBy(UserId uploader) {
        StoredFile file = StoredFile.upload("a.pdf", 10, "application/pdf", uploader, Instant.EPOCH);
        when(files.findAllByIds(List.of(file.getId()))).thenReturn(List.of(file));
        when(files.findById(file.getId())).thenReturn(Optional.of(file));
        return file;
    }

    @Test
    void 멤버가_아니면_파일을_붙일_수_없다() {
        StoredFile file = uploadedBy(outsider);

        assertThatThrownBy(() -> service.attach(outsider, node.getId(), List.of(file.getId())))
                .isInstanceOf(DomainException.Forbidden.class);
    }

    @Test
    void 남이_올린_파일은_붙일_수_없다() {
        StoredFile file = uploadedBy(manager);

        assertThatThrownBy(() -> service.attach(member, node.getId(), List.of(file.getId())))
                .isInstanceOf(DomainException.Invalid.class);
        verify(attachments, never()).save(any());
    }

    @Test
    void 이미_붙은_파일은_다시_붙이지_않는다() {
        StoredFile file = uploadedBy(member);
        NodeAttachment existing = NodeAttachment.attach(node.getId(), space.getId(), file.getId(), file.getName(),
                member, Instant.EPOCH);
        when(attachments.findByNodeAndFile(node.getId(), file.getId())).thenReturn(Optional.of(existing));

        service.attach(member, node.getId(), List.of(file.getId()));

        verify(attachments, never()).save(any());
    }

    @Test
    void 올린_사람도_관리자도_아니면_첨부를_뗄_수_없다() {
        StoredFile file = uploadedBy(manager);
        NodeAttachment attachment = NodeAttachment.attach(node.getId(), space.getId(), file.getId(),
                file.getName(), manager, Instant.EPOCH);
        when(attachments.findByNodeAndFile(node.getId(), file.getId())).thenReturn(Optional.of(attachment));

        assertThatThrownBy(() -> service.detach(member, node.getId(), file.getId(), null))
                .isInstanceOf(DomainException.Forbidden.class);
        verify(attachments, never()).delete(any());
    }

    @Test
    void 스페이스_관리자는_남이_올린_첨부도_뗄_수_있다() {
        StoredFile file = uploadedBy(member);
        NodeAttachment attachment = NodeAttachment.attach(node.getId(), space.getId(), file.getId(),
                file.getName(), member, Instant.EPOCH);
        when(attachments.findByNodeAndFile(node.getId(), file.getId())).thenReturn(Optional.of(attachment));

        service.detach(manager, node.getId(), file.getId(), null);

        verify(attachments).delete(attachment);
    }
}
