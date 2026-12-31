package com.nexus.canvas.was.web.space;

import com.nexus.canvas.application.space.query.SpaceMemberView;
import com.nexus.canvas.application.space.query.SpaceView;
import com.nexus.canvas.application.space.query.StageView;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceRole;
import java.util.List;

/// 스페이스 API의 요청·응답 모양. 응답은 도메인 ID(record)를 글자로 풀어 내보낸다.
public final class SpaceDtos {

    private SpaceDtos() {
    }

    /// `openToAll`: 전체 공개(모든 사용자가 멤버). 전역 관리자만 true로 보낼 수 있다. 없으면 false.
    public record CreateSpaceRequest(String key, String name, String desc, List<String> memberIds,
                                     Boolean openToAll) {
    }

    /// 보낸 필드만 바꾼다 (null은 바꾸지 않음). `key`는 스페이스 관리자만 바꿀 수 있다.
    /// `openToAll`은 true(켜기)만 받는다. 스페이스 관리자이면서 전역 관리자여야 한다.
    public record UpdateSpaceRequest(String name, String desc, String key, Boolean pinned, Boolean openToAll) {
    }

    public record SetMembersRequest(List<String> memberIds) {
    }

    public record ChangeMemberRoleRequest(String role) {

        SpaceRole toRole() {
            try {
                return SpaceRole.valueOf(role == null ? "" : role.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new DomainException.Invalid("역할은 MANAGER 또는 MEMBER입니다");
            }
        }
    }

    public record AddStageRequest(String name, String color) {
    }

    /// 보낸 필드만 바꾼다. `color`가 빈 문자열이면 색을 지운다. `done`은 완료 스테이지로 정하거나 푼다
    /// (여러 개 가능, 완료 스테이지는 하나 이상 남아야 한다).
    /// `position`은 옮긴 뒤의 자리(0부터)다.
    public record UpdateStageRequest(String name, String color, Boolean done, Integer position) {
    }

    public record SpaceResponse(String id, String key, String name, String desc, List<MemberResponse> members,
                         List<StageResponse> stages, boolean pinned, boolean archived, boolean openToAll) {

        static SpaceResponse from(SpaceView view) {
            return new SpaceResponse(view.id().value(), view.key().value(), view.name(), view.desc(),
                    view.members().stream().map(MemberResponse::from).toList(),
                    view.stages().stream().map(StageResponse::from).toList(),
                    view.pinned(), view.archived(), view.openToAll());
        }
    }

    public record MemberResponse(String userId, String role) {

        static MemberResponse from(SpaceMemberView view) {
            return new MemberResponse(view.userId().value(), view.role().name());
        }
    }

    public record StageResponse(String id, String name, boolean done, String color) {

        static StageResponse from(StageView view) {
            return new StageResponse(view.id().value(), view.name(), view.done(),
                    view.color() == null ? null : view.color().value());
        }
    }

    static List<UserId> userIds(List<String> values) {
        return values == null ? List.of() : values.stream().map(UserId::new).toList();
    }
}
