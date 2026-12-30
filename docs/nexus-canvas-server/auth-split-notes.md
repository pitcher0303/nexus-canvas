# 인증 모듈 분리 검토 (미정, 메모)

지금은 구현하지 않는다. 지금 결정은 `domain-model.md` 9장대로 **서버 세션**이다. 나중에 인증을 모듈로 떼어
`was`·`websocket`과 나눌 때 참고하려고 논의한 내용을 적어 둔다. 정하면 `AGENTS.md`와 `domain-model.md`의 인증 결정도 같이 바꾼다.

## 전제

- 외부 계정(Keycloak 등)은 로그인할 때만 쓰고, 그다음부터는 우리 쪽 인증 상태로 간다.
- 세션 저장소를 모듈끼리 공유하기는 싫다.
- 그러면 인증 모듈이 토큰을 발급하고, `was`·`websocket`은 resource server가 되어 토큰만 검증한다.

## 후보

| | 방식 | 장점 | 단점 |
|---|---|---|---|
| A | 인증 모듈이 서명한 JWT (비대칭키, 공개키는 JWKS) | resource server가 호출 없이 검증한다. 모듈이 독립적이다 | 폐기(비활성, 로그아웃)가 만료까지 안 먹는다 |
| B | 불투명 토큰 + introspection (RFC 7662) | 비활성·로그아웃·역할 변경이 바로 반영된다 | 요청마다 인증 모듈을 호출한다 (짧은 캐시로 줄임). 인증 모듈이 죽으면 인증이 막힌다 |
| C | Spring Authorization Server로 인증 모듈을 OAuth2 서버로 구성 | 표준 OAuth2. 토큰·갱신·JWKS 제공 | 규모가 크다. 로그인 페이지를 자기가 서빙하는 전제다 |

## A와 B가 인증 모듈에 의존하는 시점

| | A (JWT) | B (introspection) |
|---|---|---|
| 요청마다 인증 모듈 호출 | 없음 | 있음 |
| 로그인, 갱신 | 필요 | 필요 |
| 공개키(JWKS) 가져오기 | 처음과 키가 바뀔 때만. 이후 캐시 | 해당 없음 |
| 인증 모듈이 죽으면 | 발급된 토큰은 만료까지 통과. 새 로그인·갱신만 안 됨 | 모든 요청이 막힘 (캐시 시간만 버팀) |

- A의 의존은 로그인과 갱신뿐이라 인증 모듈 장애가 로그인 기능에만 영향을 준다.
- 공개키를 `was`·`websocket` 설정(`public-key-location`)에 직접 넣으면 JWKS 호출도 없앨 수 있다. 대신 키를 바꿀 때 모두 같이 배포한다.
- A의 폐기 지연은 액세스 토큰을 짧게(5~15분) 두고 갱신 토큰으로 이어 가면 줄어든다.
  갱신 토큰은 인증 모듈이 저장하므로, 비활성이면 갱신 때 거절해서 길어야 액세스 토큰 수명만큼 늦게 끊긴다.

## B의 흐름

1. 사용자가 인증 모듈에 로그인한다 (비밀번호, Keycloak). 지금과 같은 로직이다.
2. 인증 모듈이 무작위 불투명 토큰을 만들어 저장소(Redis나 DB)에 `토큰 해시 → { userId, role, 만료 }`로 저장하고 토큰을 준다.
3. 웹앱이 `was`·`websocket`을 부를 때 `Authorization: Bearer <토큰>`을 붙인다.
4. resource server가 인증 모듈의 introspection 엔드포인트에 묻고, `{ active, sub, role, exp }`를 받는다. `active: false`면 401이다.
5. 로그아웃·비활성은 인증 모듈이 저장소에서 토큰을 지우면 바로 모든 서버에서 거절된다.

- Spring: resource server에 `spring-boot-starter-security-oauth2-resource-server`와 `opaquetoken.introspection-uri`, 클라이언트 id·secret.
- 세션 공유와 비슷하지만 resource server가 저장소를 직접 알 필요가 없다. 대신 인증 모듈이 모든 요청의 의존 대상이 된다.

## C에서 Keycloak의 자리

Keycloak을 상위 발급자로 두지 않는다. 인증 모듈(Authorization Server)이 발급자이고, Keycloak은 로그인 수단 중 하나다.

1. 웹앱이 인증 모듈에 authorization code + PKCE로 로그인을 요청한다.
2. 인증 모듈이 로그인 방법을 보여 준다 (비밀번호 또는 "Keycloak으로 로그인").
3. Keycloak을 고르면 인증 모듈이 Keycloak의 클라이언트로 `oauth2Login`을 한다 (지금의 `NexusOidcUserService`와 같은 역할).
4. 돌아온 `(issuer, subject)`로 우리 `User`를 찾는다. 없으면 선택 화면(새 계정/연결)을 거친다.
5. 인증 모듈이 자기 토큰을 발급한다. `sub`은 우리 `UserId`, `role`은 우리 서버가 준 값이다.
6. `was`·`websocket`은 Keycloak 토큰이 아니라 인증 모듈 토큰만 검증한다.

- Spring Authorization Server 문서의 "Federating with an external identity provider" 패턴이다. Keycloak 제품의 identity brokering과는 다르다.
- Keycloak을 발급자로 두면 `sub`이 Keycloak 계정이 되어, 비밀번호 계정(`UserCredential`)과 서버가 주는 `role` 결정이 어긋난다.

## 코드에서 바뀌는 것

- `SessionLogin`, `SecurityConfiguration`의 세션 부분, `OidcLoginSuccessHandler`가 토큰 발급으로 바뀐다.
  선택 화면용 외부 계정 정보(`PendingExternalIdentity`)는 인증 모듈 안의 짧은 저장소나 서명한 임시 값으로 둔다.
- `was`·`websocket`은 resource server가 된다. principal이 `AuthenticatedUser`에서 토큰 정보(`sub`, 역할)로 바뀐다.
  `NexusUserPrincipalAspect`는 ID를 꺼내는 부분만 바뀐다. 역할을 토큰에 넣으면 DB 조회가 줄지만 변경이 늦게 반영된다.
- STOMP는 브라우저 WebSocket이 헤더를 못 붙이므로 CONNECT 프레임에 토큰을 실어 `StompAuthenticationInterceptor`가 검증한다.
  연결을 오래 유지하면 중간에 토큰이 폐기되어도 연결은 남는다 (A·B 공통). 주기 재확인이나 폐기 이벤트로 끊는 처리가 따로 필요하다.
- `AuthService`, `UserService`, `LoginFailedException`, 선택 화면 규칙은 거의 그대로 옮긴다.
- 공유하는 타입(`UserId` 등)은 인증 모듈 전체가 아니라 가벼운 공용 모듈에 둔다.

## 고르는 기준

- 비활성·로그아웃이 즉시 막혀야 한다 (퇴사 처리 규정 등) → B
- 인증 모듈 장애가 로그인 외 서비스로 퍼지면 안 된다 → A
- 여러 앱이 붙거나 표준 OAuth2 클라이언트 등록이 필요하다 → C
- 사내 도구 규모에 로그인 수단 몇 개라면 인증 모듈이 JWT와 갱신 토큰만 직접 발급하는 A가 가볍다.

## 분리할 때 정할 것

- [ ] 토큰 방식 (A / B / C)
- [ ] 액세스 토큰 수명, 갱신 토큰 보관 위치 (HttpOnly 쿠키가 무난)
- [ ] 역할(`role`)을 토큰에 넣을지, 요청마다 읽을지
- [ ] WebSocket 연결 중 토큰이 폐기될 때 처리
- [ ] 선택 화면용 외부 계정 정보의 보관 위치
- [ ] 로그인 화면: 웹앱 화면을 쓸지(C라면 인증 모듈의 로그인 페이지 문제)
- [ ] 모듈 나누기와 공용 모듈 구성 (`AGENTS.md`: 모듈·폴더는 개발자가 만든다)
- [ ] 문서의 "서버 세션" 결정(`AGENTS.md`, `domain-model.md` 4.1·9장) 고치기
