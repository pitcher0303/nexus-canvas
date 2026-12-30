package com.nexus.canvas.was.security;

import org.springframework.security.core.annotation.AuthenticationPrincipal;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/// 컨트롤러 메서드의 [NexusUser] 인자에 붙인다. 세션의 principal은 [AuthenticatedUser]라서
/// MVC는 이 인자를 null로 비워 두고(`errorOnInvalidType = false`), [NexusUserPrincipalAspect]가 채운다.
@Target({ElementType.PARAMETER, ElementType.METHOD})
@Retention(RetentionPolicy.RUNTIME)
@AuthenticationPrincipal(errorOnInvalidType = false)
public @interface NexusUserPrincipal {
}
