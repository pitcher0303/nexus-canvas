package com.nexus.canvas.was.security;

import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;

import org.jspecify.annotations.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/// 로컬 개발 전용 로그인. `X-User-Id: <사용자 ID>` 헤더가 있고 그 사용자가 있으며 활성이면 로그인한 것으로 본다.
/// `local` 프로파일에서만 `SecurityConfiguration`이 끼워 넣는다. 세션 로그인(`AuthController`)과 함께 쓸 수 있고,
/// 헤더가 있으면 그 사용자가 이 요청의 로그인 사용자다 (세션에는 저장하지 않는다).
public class LocalHeaderAuthenticationFilter extends OncePerRequestFilter {
    public static final String HEADER = "X-User-Id";

    private final UserRepository userRepository;

    public LocalHeaderAuthenticationFilter(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, @NonNull HttpServletResponse response, @NonNull FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HEADER);
        if (header != null && !header.isBlank()) {
            userRepository.findById(new UserId(header.trim())).filter(User::isActive).ifPresent(user ->
                    SecurityContextHolder.getContext().setAuthentication(
                            UsernamePasswordAuthenticationToken.authenticated(
                                    new AuthenticatedUser(user.getId()), null,
                                    List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())))));
        }
        chain.doFilter(request, response);
    }
}
