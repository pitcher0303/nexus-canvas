package com.nexus.canvas.was.security;

import com.nexus.canvas.application.identity.UserView;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

/// 로그인 결과를 서버 세션에 담고 꺼낸다. 비밀번호 로그인·가입·외부 계정 로그인이 모두 이것으로 끝난다.
/// 세션에는 [AuthenticatedUser](사용자 ID)만 둔다.
@Component
public class SessionLogin {
    static final String PENDING_ATTRIBUTE = "nexus.pendingIdentity";
    static final String REDIRECT_ATTRIBUTE = "nexus.loginRedirect";

    private final SecurityContextRepository repository = new HttpSessionSecurityContextRepository();
    private final SecurityContextHolderStrategy holder = SecurityContextHolder.getContextHolderStrategy();

    /// 로그인 처리. 세션 ID를 바꿔(세션 고정 공격 방어) 새 `Authentication`을 저장한다.
    public void login(HttpServletRequest request, HttpServletResponse response, UserView user) {
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        UsernamePasswordAuthenticationToken authentication = UsernamePasswordAuthenticationToken.authenticated(
                new AuthenticatedUser(user.id()), null,
                List.of(new SimpleGrantedAuthority("ROLE_" + user.role().name())));
        save(request, response, authentication);
    }

    /// 로그인 상태만 지운다 (선택 화면으로 보내는 동안 외부 계정 정보는 세션에 남긴다).
    public void clear(HttpServletRequest request, HttpServletResponse response) {
        save(request, response, null);
    }

    private void save(HttpServletRequest request, HttpServletResponse response,
                      UsernamePasswordAuthenticationToken authentication) {
        SecurityContext context = holder.createEmptyContext();
        context.setAuthentication(authentication);
        holder.setContext(context);
        repository.saveContext(context, request, response);
    }

    // ---- 외부 계정으로 처음 온 사람 (선택 화면) ----

    public void holdPending(HttpServletRequest request, PendingExternalIdentity pending) {
        request.getSession().setAttribute(PENDING_ATTRIBUTE, pending);
    }

    public Optional<PendingExternalIdentity> pending(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Object value = session == null ? null : session.getAttribute(PENDING_ATTRIBUTE);
        return value instanceof PendingExternalIdentity pending ? Optional.of(pending) : Optional.empty();
    }

    public void clearPending(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.removeAttribute(PENDING_ATTRIBUTE);
        }
    }

    // ---- 외부 로그인 뒤 돌아갈 주소 ----

    public void holdRedirect(HttpServletRequest request, String uri) {
        request.getSession().setAttribute(REDIRECT_ATTRIBUTE, uri);
    }

    /// 저장해 둔 돌아갈 주소를 꺼내고 지운다. 없으면 null.
    public String takeRedirect(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return null;
        }
        Object value = session.getAttribute(REDIRECT_ATTRIBUTE);
        session.removeAttribute(REDIRECT_ATTRIBUTE);
        return value instanceof String uri ? uri : null;
    }
}
