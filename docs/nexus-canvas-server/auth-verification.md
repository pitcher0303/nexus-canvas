# 로그인 구현 확인 목록

`feature/user-authenticate`의 로그인 구현을 서버를 띄워 확인할 항목이다. 확인한 뒤 이 파일을 지운다.
API 모양은 `backend-api.md` 3-1, 결정은 `domain-model.md` 9장 "로그인 세션·principal"이다.
컴파일(`test-compile`)까지만 했고 서버는 띄우지 않았다.

## 먼저 볼 것

- [ ] **`NexusUser` 인자가 채워지는지**: `X-User-Id: u1`로 `GET /api/me`가 200이면 채워진 것이다. 500(NPE)이면
  `NexusUserPrincipalAspect`가 컨트롤러에 안 걸린 것이다. 핸들러 메서드가 package-private이라
  CGLIB 프록시가 못 잡는 경우를 의심한다 (그러면 `public`으로 바꾸거나 인자 리졸버로 옮긴다).
- [ ] 기동 오류 없음: `was/pom.xml`에 `spring-boot-starter-aspectj`를 더했다. jar 실행에서만 나는 오류는 컴파일로 못 잡는다.

## 비밀번호 로그인 (local, 시드 `admin/admin`, `seoyeon/seoyeon`, `minjun/minjun`)

- [ ] `POST /api/auth/login {admin, admin}` → 200 User + 세션 쿠키. 같은 쿠키로 `GET /api/me`, `GET /api/spaces`가 된다
- [ ] 없는 아이디 / 틀린 비밀번호 / 형식이 틀린 아이디(`A`)가 모두 401이고 메시지가 다르다 (형식 오류는 "없는 아이디")
- [ ] `POST /api/auth/logout` → 204, 그 뒤 `GET /api/me` → 401
- [ ] `POST /api/auth/register {loginId, email, name, password}` → 201 + 쿠키(로그인됨). 같은 아이디로 또 하면 409
- [ ] 72바이트가 넘는 비밀번호로 가입하면 400
- [ ] `X-User-Id: u2` 헤더만으로도 여전히 된다 (local)

## 비활성 사용자

- [ ] DB에서 `users.deactivated_at`을 채운 뒤: 로그인 시 비활성 메시지(401), 이미 로그인한 세션으로 요청하면 401이고 세션이 끝난다

## Keycloak (외부 계정)

`nexus-keycloak/docker-compose.yaml`로 Keycloak을 띄운다 (사용자 `nexus-admin`).

- [ ] `GET /api/auth/providers`(로그인 전)가 `[{"id":"nexus-keycloak","name":...}]`을 준다. `name`은 설정에 `client-name`이 없으면 id와 같다
- [ ] 브라우저에서 `/api/auth/oauth2/nexus-keycloak?redirect-uri=/` → Keycloak 로그인 → 연결된 계정이 없으니
  `/login/select`로 간다 (웹앱에 그 화면이 아직 없으면 주소창만 확인)
- [ ] 이어서 `GET /api/auth/pending` → 공급자 값. 로그인은 안 된 상태(`GET /api/me` 401)
- [ ] `POST /api/auth/pending/create {loginId, password}` → 201 + 로그인됨. 다시 외부 로그인하면 선택 화면 없이 `redirect-uri`로 온다
- [ ] 로그아웃한 뒤 같은 `loginId`·`password`로 `POST /api/auth/login` → 200 (외부 계정으로 만든 계정도 아이디로 로그인된다)
- [ ] 다른 브라우저에서 같은 순서로 `pending/link {admin, admin}` → 200. 이미 다른 계정에 연결된 외부 계정이면 409
- [ ] 허용 목록 밖 `redirect-uri`는 400 (지금 `*`라 확인하려면 `nexus.auth.allowed-redirect-uris`를 좁혀야 한다)
- [ ] Keycloak 로그인이 실패하면 `/login?error=...`로 간다

## 운영 프로파일

- [ ] `!local`은 Redis 세션이다 (pom의 `spring-boot-starter-session-data-redis`). 세션에 들어가는 `AuthenticatedUser`,
  `PendingExternalIdentity`가 직렬화되는지, 로그인이 Redis에 남는지 본다
- [ ] 운영 yaml에는 `spring.security.oauth2.client`가 없다. 없으면 외부 로그인은 꺼지고(`oauth2Login` 미설정)
  `/api/auth/oauth2/*`는 404다. 운영에 Keycloak을 붙일 때 설정을 더한다

## 정하지 않아 임의로 둔 것 (바꿀 거면 알려 달라)

- 비밀번호 규칙: 명세에 없어서 빈 값과 72바이트 초과만 막는다 (최소 길이 없음)
- 가입하면 바로 로그인된 상태가 된다
- 로그인 실패 메시지를 나눴으므로 아이디가 있는지 밖에서 알 수 있다 (결정대로)
- 외부 로그인 뒤 보낼 웹앱 주소: 성공 `/`, 선택 화면 `/login/select`, 실패 `/login?error=`. 웹앱 화면(`/login`, `/signup`, `/setup`, `/login/select`)도 구현되어 있다
- 세션의 권한(`ROLE_*`)은 로그인할 때 값이다. 역할을 바꿔도 이미 있는 세션에는 늦게 반영된다 (컨트롤러는 `NexusUser`의 최신 역할을 쓴다)

## 아직 남은 인증 관련 작업

- 비밀번호 재설정 (요청대로 제외)
- 설정 화면의 "계정 연결/해제" 및 비밀번호 설정·변경 (로그인한 채 외부 계정을 붙이고 떼는 API·화면)
- Keycloak 클라이언트의 `redirectUris: *` 및 `nexus.auth.allowed-redirect-uris` 범위 좁히기
- (구현 완료됨: `PATCH /api/me` 태그, `GET /api/users`, 웹앱 로그인·가입·처음 실행·외부 계정 선택 화면)
