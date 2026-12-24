package com.nexus.canvas.domain.identity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexus.canvas.domain.common.DomainException;
import java.util.List;
import org.junit.jupiter.api.Test;

class UserTagsTest {

    @Test
    void 샵과_공백을_떼고_빈_값과_중복을_지운다() {
        List<String> result = new UserTags(List.of("#백엔드", "  플랫폼 ", "", "#", "백엔드")).values();

        assertThat(result).containsExactly("백엔드", "플랫폼");
    }

    @Test
    void 순서를_유지한다_첫_태그가_대표() {
        assertThat(new UserTags(List.of("b", "a", "c")).values()).containsExactly("b", "a", "c");
    }

    @Test
    void null이면_빈_목록() {
        assertThat(new UserTags(null).values()).isEmpty();
    }

    @Test
    void 열한_개째는_거부한다() {
        List<String> eleven = java.util.stream.IntStream.rangeClosed(1, 11)
                .mapToObj(i -> "t" + i).toList();

        assertThatThrownBy(() -> new UserTags(eleven))
                .isInstanceOf(DomainException.Invalid.class);
    }

    @Test
    void 스무_자를_넘으면_거부한다() {
        assertThatThrownBy(() -> new UserTags(List.of("a".repeat(21))))
                .isInstanceOf(DomainException.Invalid.class);
        assertThat(new UserTags(List.of("a".repeat(20))).values()).hasSize(1);
    }

    @Test
    void 대표_태그는_첫_번째이고_없으면_null() {
        assertThat(new UserTags(List.of("b", "a")).main()).isEqualTo("b");
        assertThat(UserTags.empty().main()).isNull();
    }

    @Test
    void 만든_뒤에는_바꿀_수_없다() {
        UserTags tags = new UserTags(List.of("a"));

        assertThatThrownBy(() -> tags.values().add("b"))
                .isInstanceOf(UnsupportedOperationException.class);
    }
}
