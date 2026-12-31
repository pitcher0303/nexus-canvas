package com.nexus.canvas.was.web.auth;

import com.nexus.canvas.application.identity.AuthService;
import com.nexus.canvas.application.identity.SetupService;
import com.nexus.canvas.application.identity.UserView;
import com.nexus.canvas.was.web.auth.AuthDtos.SetupRequest;
import com.nexus.canvas.was.web.auth.AuthDtos.SetupStatusResponse;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.was.security.NexusAuthProperties;
import com.nexus.canvas.was.security.PendingExternalIdentity;
import com.nexus.canvas.was.security.SessionLogin;
import com.nexus.canvas.was.web.auth.AuthDtos.CreateAccountRequest;
import com.nexus.canvas.was.web.auth.AuthDtos.LinkAccountRequest;
import com.nexus.canvas.was.web.auth.AuthDtos.LoginRequest;
import com.nexus.canvas.was.web.auth.AuthDtos.PendingResponse;
import com.nexus.canvas.was.web.auth.AuthDtos.ProviderResponse;
import com.nexus.canvas.was.web.auth.AuthDtos.RegisterRequest;
import com.nexus.canvas.was.web.user.UserDtos.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;

/// 로그인·가입 API. 컨트롤러는 요청을 서비스에 넘기고 결과를 세션에 담을 뿐이다 (규칙은 `AuthService`).
/// 로그아웃은 `POST /api/auth/logout`이고 `SecurityConfiguration`의 logout 설정이 처리한다 (204).
@Tag(name = "Auth", description = "로그인·회원가입·외부(OAuth2/OIDC) 계정 연동.")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private static final String REDIRECT_PARAM = "redirect-uri";

    private final AuthService authService;
    private final SetupService setupService;
    private final SessionLogin sessionLogin;
    private final NexusAuthProperties properties;
    private final ObjectProvider<ClientRegistrationRepository> clients;

    @Operation(summary = "아이디·비밀번호 로그인", description = "로그인에 성공하면 세션을 생성하고 사용자 정보를 돌려준다.")
    @PostMapping("login")
    UserResponse login(@RequestBody LoginRequest body, HttpServletRequest request, HttpServletResponse response) {
        UserView user = authService.loginWithPassword(body.loginId(), body.password());
        sessionLogin.login(request, response, user);
        return UserResponse.from(user);
    }

    /// 가입하면 바로 로그인한 상태가 된다.
    @Operation(summary = "회원가입", description = "새 계정을 만들고 바로 로그인한 상태로 전환한다.")
    @PostMapping("register")
    @ResponseStatus(HttpStatus.CREATED)
    UserResponse register(@RequestBody RegisterRequest body, HttpServletRequest request, HttpServletResponse response) {
        UserView user = authService.register(
                new AuthService.Register(body.loginId(), body.email(), body.name(), body.password()));
        sessionLogin.login(request, response, user);
        return UserResponse.from(user);
    }

    /// 처음 실행인가 (사용자가 한 명도 없다). 웹앱이 로그인 화면 대신 관리자 계정 만들기 화면을 보인다.
    @GetMapping("setup")
    SetupStatusResponse setupStatus() {
        return new SetupStatusResponse(setupService.needsSetup());
    }

    /// 처음 관리자 계정 만들기. 서버 로그의 설정 코드가 맞아야 한다. 만들면 로그인한 상태가 된다.
    @PostMapping("setup")
    @ResponseStatus(HttpStatus.CREATED)
    UserResponse setup(@RequestBody SetupRequest body, HttpServletRequest request, HttpServletResponse response) {
        UserView user = setupService.createFirstAdmin(body.code(),
                new AuthService.Register(body.loginId(), body.email(), body.name(), body.password()));
        sessionLogin.login(request, response, user);
        return UserResponse.from(user);
    }

    /// 외부 로그인 공급자 목록. 로그인 화면이 버튼을 그리는 데 쓴다. 설정된 공급자가 없으면 빈 목록이다.
    @Operation(summary = "외부 로그인 공급자 목록 조회", description = "설정된 OAuth2/OIDC 공급자 목록을 돌려준다.")
    @GetMapping("providers")
    List<ProviderResponse> providers() {
        List<ProviderResponse> providers = new ArrayList<>();
        if (clients.getIfAvailable() instanceof Iterable<?> registrations) {
            for (Object item : registrations) {
                if (item instanceof ClientRegistration registration) {
                    providers.add(new ProviderResponse(registration.getRegistrationId(), registration.getClientName()));
                }
            }
        }
        return providers;
    }

    /// 외부 계정 로그인 시작. 돌아갈 주소를 세션에 담고 공급자 로그인(`/oauth2/authorization/{id}`)으로 보낸다.
    @Operation(summary = "외부 로그인 시작", description = "돌아갈 주소를 세션에 저장한 뒤 공급자 로그인 화면으로 리다이렉트한다.")
    @GetMapping("oauth2/{registrationId}")
    ResponseEntity<Void> startOAuth2(
            @Parameter(description = "공급자 ID") @PathVariable String registrationId,
            @Parameter(description = "로그인 후 돌아갈 주소") @RequestParam(name = REDIRECT_PARAM, required = false) String redirectUri,
            HttpServletRequest request) {
        ClientRegistrationRepository registrations = clients.getIfAvailable();
        if (registrations == null || registrations.findByRegistrationId(registrationId) == null) {
            throw new DomainException.NotFound("지원하지 않는 로그인 공급자입니다");
        }
        if (redirectUri != null && !redirectUri.isBlank()) {
            if (!properties.isAllowed(redirectUri)) {
                throw new DomainException.Invalid("허용되지 않는 돌아갈 주소입니다");
            }
            sessionLogin.holdRedirect(request, redirectUri);
        }
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create("/oauth2/authorization/" + registrationId)).build();
    }

    // ---- 연결된 계정이 없는 외부 계정으로 처음 온 경우 (선택 화면) ----

    @Operation(summary = "대기 중인 외부 계정 정보 조회", description = "연결된 계정이 없는 외부 로그인 직후 세션에 보관된 공급자 정보를 돌려준다.")
    @GetMapping("pending")
    PendingResponse pending(HttpServletRequest request) {
        return PendingResponse.from(requirePending(request));
    }

    @Operation(summary = "외부 계정으로 새 계정 생성", description = "대기 중인 외부 계정과 연결된 새 계정을 만들고 로그인한다.")
    @PostMapping("pending/create")
    @ResponseStatus(HttpStatus.CREATED)
    UserResponse createFromPending(@RequestBody CreateAccountRequest body,
                                   HttpServletRequest request, HttpServletResponse response) {
        PendingExternalIdentity pending = requirePending(request);
        UserView user = authService.registerWithIdentity(pending.issuer(), pending.subject(), body.loginId(),
                firstText(body.email(), pending.email()),
                firstText(body.name(), pending.name(), pending.preferredUsername()), body.password());
        sessionLogin.clearPending(request);
        sessionLogin.login(request, response, user);
        return UserResponse.from(user);
    }

    @Operation(summary = "외부 계정을 기존 계정에 연결", description = "기존 계정의 아이디·비밀번호를 확인한 뒤 대기 중인 외부 계정을 연결하고 로그인한다.")
    @PostMapping("pending/link")
    UserResponse linkFromPending(@RequestBody LinkAccountRequest body,
                                 HttpServletRequest request, HttpServletResponse response) {
        PendingExternalIdentity pending = requirePending(request);
        UserView user = authService.linkIdentity(body.loginId(), body.password(), pending.issuer(), pending.subject());
        sessionLogin.clearPending(request);
        sessionLogin.login(request, response, user);
        return UserResponse.from(user);
    }

    private PendingExternalIdentity requirePending(HttpServletRequest request) {
        return sessionLogin.pending(request)
                .orElseThrow(() -> new DomainException.NotFound("외부 계정 정보가 없습니다. 외부 계정으로 다시 로그인하세요"));
    }

    private static String firstText(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return null;
    }
}
