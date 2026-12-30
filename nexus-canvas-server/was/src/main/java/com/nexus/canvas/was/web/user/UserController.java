package com.nexus.canvas.was.web.user;

import com.nexus.canvas.was.security.NexusUser;
import com.nexus.canvas.was.security.NexusUserPrincipal;
import com.nexus.canvas.was.web.user.UserDtos.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/// 로그인한 사용자 (`GET /api/me`). 웹앱이 새로고침 때 세션이 살아 있는지, 누구인지 확인하는 데 쓴다.
@Tag(name = "User", description = "현재 로그인한 사용자 정보.")
@RestController
@RequestMapping("/api/me")
public class UserController {

    @Operation(summary = "내 정보 조회", description = "현재 세션으로 로그인한 사용자 정보를 돌려준다.")
    @GetMapping
    UserResponse me(@NexusUserPrincipal NexusUser me) {
        return UserResponse.from(me.user());
    }
}
