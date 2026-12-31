# nexus-canvas-server

Nexus Canvas 백엔드. Spring Boot 4.2 + Java 25, Maven 멀티 모듈이다. `domain`·`application`·`infrastructure`·`was` 핵심 모듈이 구현되어 웹(`../nexus-canvas-web`)과 연동된 상태다.

| 모듈 | 상태 | 설명 |
|---|---|---|
| `domain/` | 구현됨 | 도메인 모델(애그리거트·값 객체·도메인 서비스 `NodeGraph`/`RankKey`/`FocusFactory`·이벤트) |
| `application/` | 구현됨 | 유스케이스·리스너·포트 인터페이스(파일·조회·실시간·접속 표시) |
| `infrastructure/` | 구현됨 | JPA·QueryDSL·Flyway(`V1`~`V5`)·S3(Garage)·썸네일(`ImageIoThumbnailMaker`)·인메모리 Presence 저장소 |
| `was/` | 구현됨 | Spring Boot 실행 모듈 (REST API · WebSocket STOMP · 세션/OAuth2 인증 · OpenAPI/Scalar) |
| `batch/` | 예정 | 예약 작업 모듈 (마감 임박 알림, 알림 메일, 삭제 후 30일 지난 노드·미연결 파일 영구 삭제) |

- 도메인 모델과 결정: [`docs/nexus-canvas-server/domain-model.md`](../docs/nexus-canvas-server/domain-model.md)
- API 경로와 응답 모양: [`docs/nexus-canvas-server/backend-api.md`](../docs/nexus-canvas-server/backend-api.md)
- 로그인 확인 목록 / 인증 분리 메모: [`docs/nexus-canvas-server/auth-verification.md`](../docs/nexus-canvas-server/auth-verification.md), [`docs/nexus-canvas-server/auth-split-notes.md`](../docs/nexus-canvas-server/auth-split-notes.md)
- AI 도구용 작업 규칙: `AGENTS.md`

## 구현된 기능

- **인증·사용자 (`identity`)**: 처음 실행 설정 코드(`/api/auth/setup`), 회원가입·비밀번호 로그인(bcrypt)·세션 쿠키(`!local` Redis 세션), 외부 계정 OAuth2/OIDC(Keycloak) 및 새 계정 생성/기존 계정 연결(`/api/auth/pending/*`), 프로필 태그(`/api/me`), 전체 사용자 목록(`/api/users`, 비활성 포함), `local` 프로파일 `X-User-Id` 헤더 인증
- **스페이스·스프린트 (`space`)**: 스페이스 생성·수정·키 변경(이력 유지)·보관/보관 해제·멤버/역할(`MANAGER`/`MEMBER`)·즐겨찾기·전체 공개(`openToAll`, 가입자 자동 참여), 스테이지 추가/수정/순서/다중 완료/삭제, 스프린트 CRUD 및 삭제 시 노드 처리(`keep`/`next`/`backlog`)
- **노드 (`work`)**: 스페이스 단위 잠금(`NodeSequence`), `RankKey` 문자열 순서, 생성(이웃 기준·원본 메시지 시스템 기록)·수정(담당자 없음 허용)·기간 변경(하위 동시 이동)·이동(`move`/`inside`)·묶기(`wrap`)·소프트 삭제·되살리기, 노드 활동(시스템 기록 리스너·댓글·대화 언급/연결/스레드 조회), 노드 직접 첨부 및 대화 첨부 숨김
- **포커스 (`focus`)**: 포커스 조회·추가(제목 `#` 노드 참조 자동 연결·같은 날 중복 합치기)·수정(체크리스트·메모·기간)·삭제·밀린 포커스 오늘로 옮기기
- **채팅 (`messaging`)**: 나와의 대화(최초 조회 시 자동 생성)·DM·그룹·스페이스 채널·노드 스레드, 커서 기반 메시지 페이지네이션, 전송(`replyTo`/`alsoTo`/파일)·공유·노드 연결·소프트 삭제·검색, 메시지 `kind`/`systemType` 기반 시스템 메시지, 방·스레드 읽음 처리 시 알림 자동 읽음
- **파일 (`file`)**: S3 호환 저장소(Garage) 업로드(최대 100MB)·권한 검사 스트리밍 다운로드·이미지 썸네일 생성(320px PNG)
- **알림·실시간 (`notification`, `presence`, `websocket`)**: 멘션·스레드·담당 지정·노드 상태 변경(스페이스 즐겨찾기 포함, 요청 단위 묶기) 알림 생성·목록·읽음, STOMP(`/ws/nexus`, `/user/queue/events`) 실시간 발행, 노드 이동·편집 접속 표시(`GET /api/spaces/:id/presence`, `/app/spaces/:id/presence`)
- **API 문서**: 전체 컨트롤러·DTO에 OpenAPI(SpringDoc Scalar) 설명 적용

## 남은 작업

- **예약 작업 모듈 (`batch/`)**: 마감 임박 알림(`DUE`), 중요 알림 메일(SMTP), 삭제 후 30일 경과 노드 영구 삭제, 미연결 고아 파일 정리
- **알림 설정 API**: `GET/PUT /api/me/notification-preferences` (도메인·테이블은 구현됨, 컨트롤러·서비스·웹 연동 필요)
- **로그인 수단 관리 및 비밀번호 재설정**: `GET/DELETE /api/me/identities`, `PUT /api/me/password`, 비밀번호 재설정 토큰 발송·변경 API (도메인·테이블은 준비됨)
- **노드 표시 키 조회**: `/nodes/NX-104`처럼 표시 키(예전 키 포함)로 노드를 찾는 API/경로
- **운영 전환 점검**: 운영 DB(PostgreSQL) 드라이버·프로파일 설정, 다중 서버 확장 시 `PresenceStore` Redis 교체 및 외부 STOMP 브로커 검토, Keycloak `redirectUris`·`nexus.auth.allowed-redirect-uris` 범위 축소

## 추가 개발건 (알림 개발 이후)
- 스페이스와 캔버스 분리: 현재 1:1 관계인 캔버스를 분리하여 1:N 관계로 변경한다, 작업량이 많다, 노드와 space 가 맺고 있는 id 관계를 바꿔줘야한다., 또한 캔버스 테이블이 추가 되어야 하고 노드는 여러 캔버스에 할당 되게 바뀌어야한다., 캔버스는 즐겨찾기가 추가 되어야 하며 사용자 별로 즐겨찾기가 관리되고 즐겨찾기 추가 순서대로 ordering 을 하여 별도 ordering 없이 겸할 수 있도록한다. 웹에서는 canvas 메뉴에서 적절하게 canvas 를 선택하여 변경 할 수 있게 한다. 노드 이동, 편집 이벤트는 현재그대로 두더라도 문제는 생기지 않을 것으로 보인다.
- 노드에 태그를 추가한다, 카드목록, 노드 상세 등에 표시되고 나와야 하며, 검색으로 활용 할 수 있도록 한다.
- 노드의 복제 기능을 추가한다. 첨부파일, 연결구조, 연결대화, 최근 활동을 제외하여 복제를 실행한다.