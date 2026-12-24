package com.nexus.canvas.domain.work;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.StageId;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class NodeTest {

    private final UserId owner = new UserId("u1");

    private Node node() {
        NodeDraft draft = new NodeDraft(SpaceId.generate(), null, " 로그인 만들기 ", null,
                StageId.generate(), owner, null, null, null);
        return Node.create(draft, 1, 0);
    }

    @Test
    void 만들면_제목을_다듬고_기본값을_채운다() {
        Node node = node();

        assertThat(node.getTitle()).isEqualTo("로그인 만들기");
        assertThat(node.getPriority()).isEqualTo(Priority.MID);
        assertThat(node.getPeriod().isEmpty()).isTrue();
        assertThat(node.isRoot()).isTrue();
    }

    @Test
    void 제목이_비면_거부한다() {
        assertThatThrownBy(() -> node().retitle("  ")).isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 자기_자신_밑에는_둘_수_없다() {
        Node node = node();

        assertThatThrownBy(() -> node.placeAt(node.getId(), 0))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 삭제해도_상위와_순서는_그대로_두고_되살린다() {
        Node node = node();
        node.placeAt(NodeId.generate(), 3);
        NodeId parent = node.getParentId();

        node.softDelete(owner, Instant.now());
        assertThat(node.isDeleted()).isTrue();
        assertThat(node.getParentId()).isEqualTo(parent);
        assertThat(node.getOrder()).isEqualTo(3);

        node.restore();
        assertThat(node.isDeleted()).isFalse();
        assertThat(node.getDeletedBy()).isNull();
    }
}
