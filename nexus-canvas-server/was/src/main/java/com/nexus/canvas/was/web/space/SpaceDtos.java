package com.nexus.canvas.was.web.space;

import com.nexus.canvas.application.space.query.SpaceMemberView;
import com.nexus.canvas.application.space.query.SpaceView;
import com.nexus.canvas.application.space.query.StageView;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.space.SpaceRole;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/// 스페이스 API의 요청·응답 모양. 응답은 도메인 ID(record)를 글자로 풀어 내보낸다.
public final class SpaceDtos {

    private SpaceDtos() {
    }

    /// `openToAll`: 전체 공개(모든 사용자가 멤버). 전역 관리자만 true로 보낼 수 있다. 없으면 false.
    @Schema(description = "스페이스 생성 요청")
    public record CreateSpaceRequest(
            @Schema(description = "스페이스 키 (예: NX, 대문자로 정규화)") String key,
            @Schema(description = "스페이스 이름") String name,
            @Schema(description = "설명") String desc,
            @Schema(description = "초기 멤버 사용자 ID 목록") List<String> memberIds,
            @Schema(description = "전체 공개 (모든 사용자가 멤버, 전역 관리자만 true 가능, 생략 시 false)") Boolean openToAll
    ) {
    }

    /// 보낸 필드만 바꾼다 (null은 바꾸지 않음). `key`는 스페이스 관리자만 바꿀 수 있다.
    /// `openToAll`은 true(켜기)만 받는다. 스페이스 관리자이면서 전역 관리자여야 한다.
    @Schema(description = "스페이스 수정 요청 (보낸 필드만 변경)")
    public record UpdateSpaceRequest(
            @Schema(description = "스페이스 이름") String name,
            @Schema(description = "설명") String desc,
            @Schema(description = "스페이스 키 (관리자만 변경 가능)") String key,
            @Schema(description = "상단 고정 여부") Boolean pinned,
            @Schema(description = "전체 공개로 바꾸기 (true만 허용, 끌 수 없음)") Boolean openToAll
    ) {
    }

    @Schema(description = "스페이스 멤버 교체 요청")
    public record SetMembersRequest(
            @Schema(description = "멤버 사용자 ID 목록 (전체 교체)") List<String> memberIds
    ) {
    }

    @Schema(description = "멤버 역할 변경 요청")
    public record ChangeMemberRoleRequest(
            @Schema(description = "역할 (MANAGER 또는 MEMBER)") String role
    ) {

        SpaceRole toRole() {
            try {
                return SpaceRole.valueOf(role == null ? "" : role.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new DomainException.Invalid("역할은 MANAGER 또는 MEMBER입니다");
            }
        }
    }

    @Schema(description = "스테이지 추가 요청")
    public record AddStageRequest(
            @Schema(description = "스테이지 이름") String name,
            @Schema(description = "색상 코드 (생략 가능)") String color
    ) {
    }

    /// 보낸 필드만 바꾼다. `color`가 빈 문자열이면 색을 지운다. `done`은 완료 스테이지로 정하거나 푼다
    /// (여러 개 가능, 완료 스테이지는 하나 이상 남아야 한다).
    /// `position`은 옮긴 뒤의 자리(0부터)다.
    @Schema(description = "스테이지 수정 요청 (보낸 필드만 변경)")
    public record UpdateStageRequest(
            @Schema(description = "스테이지 이름") String name,
            @Schema(description = "색상 코드 (빈 문자열이면 삭제)") String color,
            @Schema(description = "완료 스테이지로 지정(true)·해제(false). 여러 개 가능, 하나 이상 남아야 함") Boolean done,
            @Schema(description = "이동할 위치 (0부터)") Integer position
    ) {
    }

    @Schema(description = "스페이스 응답")
    public record SpaceResponse(String id, String key, String name, String desc, List<MemberResponse> members,
                         List<StageResponse> stages, boolean pinned, boolean archived, boolean openToAll) {

        static SpaceResponse from(SpaceView view) {
            return new SpaceResponse(view.id().value(), view.key().value(), view.name(), view.desc(),
                    view.members().stream().map(MemberResponse::from).toList(),
                    view.stages().stream().map(StageResponse::from).toList(),
                    view.pinned(), view.archived(), view.openToAll());
        }
    }

    @Schema(description = "스페이스 멤버")
    public record MemberResponse(String userId, String role) {

        static MemberResponse from(SpaceMemberView view) {
            return new MemberResponse(view.userId().value(), view.role().name());
        }
    }

    @Schema(description = "스페이스 스테이지")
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
