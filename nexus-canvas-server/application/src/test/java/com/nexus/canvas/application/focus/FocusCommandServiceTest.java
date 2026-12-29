package com.nexus.canvas.application.focus;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.focus.Focus;
import com.nexus.canvas.domain.focus.FocusFactory;
import com.nexus.canvas.domain.focus.FocusRepository;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/// 소유자 확인, 중복 합치기, 연결 노드 검사처럼 서비스가 맡은 부분만 확인한다.
class FocusCommandServiceTest {
    private final UserId me = new UserId("u1");
    private final UserId other = new UserId("u2");
    private final LocalDate day = LocalDate.of(2027, 1, 4);

    private final FocusRepository focusRepository = mock(FocusRepository.class);
    private final NodeRepository nodeRepository = mock(NodeRepository.class);
    private FocusCommandService service;

    @BeforeEach
    void setUp() {
        when(focusRepository.save(any(Focus.class))).thenAnswer(call -> call.getArgument(0));
        service = new FocusCommandService(focusRepository, nodeRepository,
                new SpaceAccess(mock(SpaceRepository.class), mock(UserRepository.class)),
                Clock.fixed(Instant.parse("2027-01-10T00:00:00Z"), ZoneId.of("Asia/Seoul")));
    }

    private Focus existing(String title) {
        return FocusFactory.add(me, title, day, null, List.of(), List.of()).focus();
    }

    @Test
    void 남의_포커스는_고칠_수_없다() {
        Focus focus = existing("보고서");
        when(focusRepository.findById(focus.getId())).thenReturn(Optional.of(focus));

        assertThatThrownBy(() -> service.delete(other, focus.getId()))
                .isInstanceOf(DomainException.Forbidden.class);
    }

    @Test
    void 같은_날_같은_제목의_미완료_포커스가_있으면_새로_만들지_않는다() {
        Focus focus = existing("보고서");
        when(focusRepository.findOpenByOwnerAndDate(me, day)).thenReturn(List.of(focus));

        FocusCommandService.Added added = service.add(me,
                new FocusCommandService.AddFocus("  보고서  ", day, null, List.of()));

        assertThat(added.duplicated()).isTrue();
        assertThat(added.focus().id()).isEqualTo(focus.getId());
    }

    @Test
    void 없는_노드는_연결할_수_없다() {
        when(nodeRepository.findById(any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.add(me,
                new FocusCommandService.AddFocus("보고서", day, null, List.of(new NodeId("missing")))))
                .isInstanceOf(DomainException.Invalid.class);
    }
}
