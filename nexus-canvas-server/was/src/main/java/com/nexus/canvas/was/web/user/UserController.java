package com.nexus.canvas.was.web.user;

import com.nexus.canvas.application.identity.UserService;
import com.nexus.canvas.application.identity.UserView;
import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import com.nexus.canvas.was.web.user.UserDtos.UpdateMeRequest;
import com.nexus.canvas.was.web.user.UserDtos.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/// 로그인한 사용자(`/api/me`)와 사용자 목록(`/api/users`).
/// 웹앱이 새로고침 때 세션이 살아 있는지, 누구인지 확인하고, 멘션·담당자·초대 목록을 채우는 데 쓴다.
@Tag(name = "User", description = "현재 로그인한 사용자 정보.")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class UserController {
    private final UserService users;

    @Operation(summary = "내 정보 조회", description = "현재 세션으로 로그인한 사용자 정보를 돌려준다.")
    @GetMapping("/me")
    UserResponse me(@NexusUserPrincipal NexusUser me) {
        return UserResponse.from(me.user());
    }

    /// 내 정보를 바꾼다. 보낸 필드만 바꾼다 (null은 바꾸지 않음). 지금은 `tags`만 있다.
    @PatchMapping("/me")
    UserResponse updateMe(@NexusUserPrincipal NexusUser me, @RequestBody UpdateMeRequest request) {
        UserView user = request.tags() == null ? me.user() : users.changeTags(me.userId(), request.tags());
        return UserResponse.from(user);
    }

    /// 사용자 전체 (이름순, 퇴사자는 `active: false`). 로그인한 사람이면 누구나 읽는다.
    @GetMapping("/users")
    List<UserResponse> list(@NexusUserPrincipal NexusUser me) {
        return users.getUsers().stream().map(UserResponse::from).toList();
    }
}
