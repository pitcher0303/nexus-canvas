package com.nexus.canvas.was.web.user;

import com.nexus.canvas.application.identity.UserView;
import com.nexus.canvas.domain.identity.Role;
import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

/// 사용자 응답. 모양은 웹앱 `types.ts`의 `User`를 따른다 (`online`은 Presence에서 따로 붙인다).
public final class UserDtos {
    private UserDtos() {
    }

    /// `tags`: 통째로 바꾼다. 앞의 `#`·공백은 떼고 중복·빈 값은 빼며, 10개·20자를 넘으면 400.
    public record UpdateMeRequest(List<String> tags) {
    }

    /// role: 웹은 `admin`/`user` 둘만 안다. SYSTEM_ADMIN과 ADMIN은 `admin`이다.
    /// active: false면 비활성(퇴사). 화면은 "퇴사"를 붙이고 고르는 목록에서는 뺀다.
    @Schema(description = "사용자 정보")
    public record UserResponse(
            String id,
            String loginId,
            String name,
            @Schema(description = "권한 (admin 또는 user)") String role,
            String color,
            List<String> tags,
            boolean active
    ) {
        public static UserResponse from(UserView user) {
            return new UserResponse(
                    user.id().value(),
                    user.loginId(),
                    user.name(),
                    user.role() == Role.USER ? "user" : "admin",
                    user.color() == null ? null : user.color().value(),
                    user.tags(),
                    user.isActive());
        }
    }
}
