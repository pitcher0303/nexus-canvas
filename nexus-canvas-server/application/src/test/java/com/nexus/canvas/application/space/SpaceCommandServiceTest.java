package com.nexus.canvas.application.space;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexus.canvas.application.space.query.SpaceQueryRepository;
import com.nexus.canvas.application.space.query.SpaceView;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.LoginId;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.space.Space;
import com.nexus.canvas.domain.space.SpaceKey;
import com.nexus.canvas.domain.space.SpacePreferenceRepository;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.space.SpaceRole;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;

/// 권한과 멤버 규칙처럼 서비스가 맡은 부분만 확인한다 (스페이스 규칙 자체는 도메인이 지킨다).
class SpaceCommandServiceTest {
    private final UserId manager = new UserId("u1");
    private final UserId member = new UserId("u2");

    private final SpaceRepository spaceRepository = mock(SpaceRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final SpaceQueryRepository spaceQueryRepository = mock(SpaceQueryRepository.class);
    private SpaceCommandService service;
    private Space space;

    @BeforeEach
    void setUp() {
        space = Space.create(new SpaceKey("NX"), "넥서스", "", manager, Instant.EPOCH);
        space.addMember(member, SpaceRole.MEMBER, Instant.EPOCH);
        when(spaceRepository.findById(space.getId())).thenReturn(Optional.of(space));
        when(spaceRepository.save(any(Space.class))).thenAnswer(call -> call.getArgument(0));
        when(userRepository.findById(any())).thenReturn(Optional.of(
                User.register(new LoginId("plain"), "plain@example.com", "일반")));

        service = new SpaceCommandService(spaceRepository, mock(SpacePreferenceRepository.class), userRepository,
                mock(NodeRepository.class), spaceQueryRepository,
                new SpaceAccess(spaceRepository, userRepository),
                mock(ApplicationEventPublisher.class), Clock.fixed(Instant.EPOCH, ZoneOffset.UTC));
    }

    @Test
    void 이미_쓰는_키로는_스페이스를_만들_수_없다() {
        when(spaceRepository.isKeyAvailable(any(), any())).thenReturn(false);

        assertThatThrownBy(() -> service.create(manager,
                new SpaceCommandService.CreateSpace(new SpaceKey("NX"), "새 스페이스", "", List.of(), false)))
                .isInstanceOf(DomainException.Conflict.class);
    }

    @Test
    void 전체_공개_스페이스는_전역_관리자만_만든다() {
        when(spaceRepository.isKeyAvailable(any(), any())).thenReturn(true);

        assertThatThrownBy(() -> service.create(manager,
                new SpaceCommandService.CreateSpace(new SpaceKey("ALL"), "전체", "", List.of(), true)))
                .isInstanceOf(DomainException.Forbidden.class);
    }

    @Test
    void 전체_공개는_끌_수_없다() {
        space.openToAll(List.of(), Instant.EPOCH);

        assertThatThrownBy(() -> service.update(manager, space.getId(),
                new SpaceCommandService.UpdateSpace(null, null, null, null, false)))
                .isInstanceOf(DomainException.class);
    }

    @Test
    void 새_사용자는_전체_공개_스페이스에_멤버로_들어간다() {
        UserId newcomer = new UserId("u-new");
        when(spaceRepository.findAllOpenToAll()).thenReturn(List.of(space));

        service.joinOpenSpaces(newcomer);

        assertThat(space.isMember(newcomer)).isTrue();
    }

    @Test
    void 키는_스페이스_관리자만_바꾼다() {
        assertThatThrownBy(() -> service.update(member, space.getId(),
                new SpaceCommandService.UpdateSpace(null, null, new SpaceKey("NY"), null, null)))
                .isInstanceOf(DomainException.Forbidden.class);
    }

    @Test
    void 이름은_멤버면_바꾼다() {
        when(spaceQueryRepository.findSpace(space.getId(), member)).thenReturn(Optional.of(
                new SpaceView(space.getId(), space.getKey(), "새 이름", "", List.of(), List.of(), false, false, false)));

        service.update(member, space.getId(),
                new SpaceCommandService.UpdateSpace("새 이름", null, null, null, null));


        verify(spaceRepository).save(space);
        assertThat(space.getName()).isEqualTo("새 이름");
    }

    @Test
    void 멤버가_아니면_스테이지를_추가할_수_없다() {
        assertThatThrownBy(() -> service.addStage(new UserId("u9"), space.getId(), "검토", null))
                .isInstanceOf(DomainException.Forbidden.class);
    }

    @Test
    void 마지막_관리자를_빼는_멤버_교체는_거부한다() {
        assertThatThrownBy(() -> service.setMembers(manager, space.getId(), List.of(member)))
                .isInstanceOf(DomainException.Invalid.class);
    }
}
