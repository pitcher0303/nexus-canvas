package com.nexus.canvas.was.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/// 로그인 설정 (`nexus.auth.*`).
///
/// - allowedRedirectUris: 외부 로그인 뒤 돌아갈 수 있는 주소. `*`이면 모두 허용한다 (지금은 `*`, 나중에 좁힌다)
/// - defaultRedirectUri: 돌아갈 주소를 안 정했을 때
/// - pendingRedirectUri: 연결된 계정이 없을 때 보낼 선택 화면
/// - failureRedirectUri: 외부 로그인이 실패했을 때 (`?error=메시지`가 붙는다)
@ConfigurationProperties("nexus.auth")
public record NexusAuthProperties(
        List<String> allowedRedirectUris,
        String defaultRedirectUri,
        String pendingRedirectUri,
        String failureRedirectUri
) {
    public NexusAuthProperties {
        allowedRedirectUris = allowedRedirectUris == null || allowedRedirectUris.isEmpty()
                ? List.of("*") : List.copyOf(allowedRedirectUris);
        defaultRedirectUri = blankTo(defaultRedirectUri, "/");
        pendingRedirectUri = blankTo(pendingRedirectUri, "/login/select");
        failureRedirectUri = blankTo(failureRedirectUri, "/login");
    }

    /// 같은 사이트의 경로(`/...`)나 http(s) 주소만, 그리고 허용 목록에 있을 때만 true.
    public boolean isAllowed(String uri) {
        if (uri == null || uri.isBlank() || uri.startsWith("//") || uri.contains("\\")) {
            return false;
        }
        boolean shape = uri.startsWith("/") || uri.startsWith("http://") || uri.startsWith("https://");
        return shape && allowedRedirectUris.stream()
                .anyMatch(allowed -> allowed.equals("*") || uri.startsWith(allowed));
    }

    private static String blankTo(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }
}
