package com.nexus.canvas.was.security;

import com.nexus.canvas.application.identity.UserService;
import com.nexus.canvas.application.identity.UserView;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.core.annotation.Order;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.lang.annotation.Annotation;

/// `@NexusUserPrincipal NexusUser` 인자를 채운다. 세션의 principal([AuthenticatedUser])에서 사용자 ID를 꺼내
/// 그때그때 [UserView]와 연결된 외부 계정을 읽어 [NexusUser]로 넘긴다. 세션에 오래된 정보가 남지 않고,
/// 비활성화된 사용자는 여기서 세션이 끝나며 401이 된다 (`ApiExceptionHandler`).
@Aspect
@Component
@Order(Integer.MAX_VALUE)
@RequiredArgsConstructor
public class NexusUserPrincipalAspect {
    private final UserService userService;

    @Around("execution(* com.nexus.canvas..*.*(.., @com.nexus.canvas.was.security.NexusUserPrincipal (*), ..))")
    public Object fillNexusUser(ProceedingJoinPoint joinPoint) throws Throwable {
        Object[] args = joinPoint.getArgs();
        Annotation[][] annotations = ((MethodSignature) joinPoint.getSignature()).getMethod().getParameterAnnotations();
        NexusUser current = null;
        boolean resolved = false;
        for (int i = 0; i < args.length && i < annotations.length; i++) {
            if (args[i] == null && isNexusUserParameter(annotations[i])) {
                if (!resolved) {
                    current = resolve();
                    resolved = true;
                }
                args[i] = current;
            }
        }
        return joinPoint.proceed(args);
    }

    private static boolean isNexusUserParameter(Annotation[] annotations) {
        for (Annotation annotation : annotations) {
            if (annotation instanceof NexusUserPrincipal) {
                return true;
            }
        }
        return false;
    }

    /// 로그인하지 않았으면 null (보호된 경로는 보안 필터가 먼저 401로 막는다).
    private NexusUser resolve() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof AuthenticatedUser(UserId userId))) {
            return null;
        }
        UserView user = userService.getUserById(userId)
                .orElseThrow(() -> new InsufficientAuthenticationException("사용자를 찾을 수 없습니다. 다시 로그인하세요"));
        if (!user.isActive()) {
            endSession();
            throw new DisabledException("비활성화된 계정입니다");
        }
        return new NexusUser(user, userService.getIdentities(userId));
    }

    private static void endSession() {
        SecurityContextHolder.clearContext();
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            HttpSession session = attributes.getRequest().getSession(false);
            if (session != null) {
                session.invalidate();
            }
        }
    }
}
