<p align="center">
  <img src="nexus-canvas-web/public/favicon.svg" width="72" alt="Nexus Canvas 로고" />
</p>

<h1 align="center">Nexus Canvas</h1>

<p align="center">채팅과 업무(노드)를 하나로 잇는 협업 공간</p>

---

Nexus Canvas는 팀 대화와 업무 관리를 한곳에 모은 협업 도구입니다.
대화하다 `#NX-104`처럼 업무 번호를 적으면 그 업무로 바로 이어지고, 업무마다 대화(스레드)와 첨부 파일이 따라붙습니다.
같은 업무가 캔버스(칸반), 타임라인(간트), 포커스(캘린더)에 함께 보여서, 어느 화면에서 바꿔도 다른 화면에 그대로 반영됩니다.

사내망에서 운영하는 것을 전제로 만들고 있습니다. **웹 화면(React)과 백엔드(Spring Boot `was`)의 핵심 기능 구현과 연동(REST · WebSocket · 인증)까지 완료된 상태**이며, 백엔드 없이 가짜 API(MSW)만으로도 모든 화면을 써 볼 수 있습니다. 예약 작업(`batch/`)과 일부 부가 기능·추가 개발건이 남아 있습니다.

## 주요 기능

| 메뉴 | 내용 |
|---|---|
| **허브** | 스페이스 목록과 요약, 내 마감 임박 카드(3일 이내·지연 포함), 내 노드, 최근 대화 |
| **채팅** | 나와의 대화·1:1·그룹·스페이스 대화. `#` 노드 언급, `@` 멘션, 마크다운, 답장, 공유, 기존 노드에 연결, 메시지로 노드 만들기, 파일 첨부(끌어다 놓기·붙여넣기), 커서 기반 이전 메시지 불러오기 |
| **노드 스레드** | 노드마다 하나씩 있는 대화. 채팅 옆 패널이나 작은 창으로 열고, 멤버가 직접 종료·재오픈 |
| **캔버스** | 칸반. 스테이지(상태)·색 관리, 여러 완료 스테이지, 스테이지 접기, 끌어서 옮기기, 담당자(담당자 없음·퇴사자 포함)·마감·스프린트 필터, 루트·하위 노드 묶어 보기, 다른 사람 이동·편집 중 표시(실시간) |
| **타임라인** | 간트 차트와 스프린트 보드. 간트 막대 양 끝 끌기로 기간 변경(하위 함께 이동), 아웃라이너 방식 행 끌기(`Tab`·`Alt+화살표` 포함) |
| **포커스** | 내 할 일(Focus)과 노드 일정을 한 캘린더에. 메모·체크리스트, 밀린 일 오늘로 옮기기 |
| **알림** | 멘션·스레드 답글·담당 지정·노드 상태 변경 실시간 알림(STOMP), 방·스레드 읽음 시 알림 자동 읽음 |
| **스페이스** | 스페이스 정보·멤버·역할 관리, 전체 공개 스페이스, 스페이스 보관·보관 해제, 휴지통(노드 삭제·되살리기) |
| **인증** | 처음 실행 관리자 설정(`/setup`), 회원가입(`/signup`), 비밀번호·외부 계정(OAuth2/OIDC, Keycloak) 로그인 및 계정 연결(`/login/select`) |

공통으로 `Ctrl+K` 검색·명령 창, 어디서나 같은 노드 우클릭 메뉴(상위 노드 바꾸기 포함), 노드 미리보기 패널, 사용자 태그(팀·역할 표시, 동명이인 구분), 자체 날짜 선택기(`DatePicker`)가 있습니다.

## 빠르게 실행해 보기

### 1) 웹만 가짜 API(MSW)로 실행

필요한 것: Node.js 26, pnpm 12

```bash
git clone <저장소 주소>
cd nexus-canvas/nexus-canvas-web
pnpm install
pnpm dev
```

http://localhost:5173 을 열고 아이디 `probe`, 아무 비밀번호로 로그인합니다.
백엔드 없이 브라우저 안의 가짜 API(MSW)와 예시 데이터로 동작하며, 새로고침하면 데이터가 처음 상태로 돌아갑니다.

### 2) 실제 백엔드(Spring)와 함께 실행

필요한 것: Java 25, Maven Wrapper(`./mvnw`), (선택) Garage S3 / Keycloak

```bash
# 터미널 1: 백엔드 (기본 local 프로파일, 포트 8080, H2 DB + 시드 계정 admin/seoyeon/minjun)
cd nexus-canvas/nexus-canvas-server
./mvnw -pl was spring-boot:run

# 터미널 2: 웹 (가짜 API를 끄고 /api · /ws를 서버로 프록시)
cd nexus-canvas/nexus-canvas-web
pnpm dev:server
```

서버 주소가 `http://localhost:8080`이 아니면 `NEXUS_SERVER=http://호스트:포트 pnpm dev:server`로 실행합니다.

> 사내망 설정: `nexus-canvas-web/pnpm-workspace.yaml`에 인증서 검사를 끄는 `strictSsl: false`가 들어 있습니다. 사내 프록시용 설정이라, 외부망에서는 지우고 쓰는 것을 권합니다.

## 기술 스택

| 영역 | 사용 |
|---|---|
| 프론트엔드 | React 19, TypeScript 6, Vite 8, React Compiler |
| 상태·데이터 | TanStack Query 5(서버 데이터), Zustand 5(화면 상태), react-router 8, `@stomp/stompjs`(실시간) |
| 가짜 API | MSW 3 (같은 핸들러를 브라우저와 테스트에서 같이 쓴다) |
| 마크다운 | marked + DOMPurify |
| 테스트 | Vitest 5, Testing Library, jsdom |
| 백엔드 | Java 25, Spring Boot 4.2, Maven 멀티 모듈(`domain`, `application`, `infrastructure`, `was`), JPA · QueryDSL · Flyway |
| 백엔드 연동 | Spring Security(세션 + OAuth2/OIDC), WebSocket(STOMP), S3 호환 저장소(Garage), OpenAPI(SpringDoc Scalar) |

## 저장소 구성

```
nexus-canvas/
├── AGENTS.md              AI 도구가 같이 읽는 작업 안내
├── ai-config/             AI 도구 공용 설정 (공용·조건부·Kiro 전용)
├── nexus-canvas-web/      React 웹앱 (실제 서버 연동 + 가짜 API 포함)
├── nexus-canvas-server/   Spring Boot 백엔드 (domain · application · infrastructure · was)
└── docs/
    ├── nexus-canvas-server/   API 명세(backend-api.md), 도메인 모델(domain-model.md), 인증 메모·확인 목록
    ├── nexus-canvas-web/      프로젝트 구조(project-structure.md), 웹↔서버 연동 확인(api-gap.md), 지난 설계(old/)
    └── mockup/                초기 HTML 목업
```

웹(`domain/wire.ts`)과 MSW·서버가 모두 `docs/nexus-canvas-server/backend-api.md`의 실제 서버 API 모양에 맞춰져 있습니다. `pnpm dev`는 MSW, `pnpm dev:server`는 실제 Spring 서버로 붙습니다.

## 문서

| 문서 | 내용 |
|---|---|
| [nexus-canvas-web/README.md](nexus-canvas-web/README.md) | 웹앱 실행·명령·화면 주소·사내망 메모 |
| [nexus-canvas-server/README.md](nexus-canvas-server/README.md) | 백엔드 모듈 구성·현황·남은 개발건 |
| [docs/nexus-canvas-web/project-structure.md](docs/nexus-canvas-web/project-structure.md) | 웹 폴더 역할, 데이터 흐름, 공용 흐름, 테스트, 작업 규칙 |
| [docs/nexus-canvas-web/api-gap.md](docs/nexus-canvas-web/api-gap.md) | 웹↔서버 연동 확인 항목과 남은 작업 |
| [docs/nexus-canvas-server/backend-api.md](docs/nexus-canvas-server/backend-api.md) | API 경로·요청·응답·규칙, 실시간 이벤트(STOMP), 남은 API 작업 |
| [docs/nexus-canvas-server/domain-model.md](docs/nexus-canvas-server/domain-model.md) | 백엔드 도메인 모델 (DDD), 설계 결정, 남은 질문 |

## 진행 상황

- [x] 0단계: 기반 (빌드·검사·테스트 설정)
- [x] 1단계: 기본 UI 부품
- [x] 2단계: 공용 도메인 (타입·규칙·가짜 API)
- [x] 3단계: 앱 틀 (사이드바·검색·명령 창·작은 창·알림 벨)
- [x] 4단계: 화면 (허브·캔버스·타임라인·포커스·스페이스·알림)
- [x] 5단계: 채팅 (스레드·멘션·공유·첨부 파일)
- [x] 6단계: 백엔드(Spring `domain`/`application`/`infrastructure`/`was`) 구현 및 웹 연동 — REST API, 실시간(STOMP + 노드 접속 표시), 세션·OAuth2(Keycloak) 인증, 파일/썸네일, 알림(멘션·스레드·담당·상태), OpenAPI 문서
- [ ] 남은 핵심 작업:
  - 예약 작업 모듈(`batch/`): 마감 임박 알림(`DUE`), 알림 메일(SMTP), 삭제 후 30일 경과 노드 및 미연결 파일 영구 삭제
  - 알림 설정 서버 저장(`GET/PUT /api/me/notification-preferences`) 및 웹 연동
  - 사용자 설정의 로그인 수단 관리(외부 계정 연결·해제, 비밀번호 설정·변경) 및 비밀번호 재설정
  - 노드 표시 키 주소(`/nodes/NX-104`) 열기 지원
- [ ] 추가 개발건 (`nexus-canvas-server/README.md`): 스페이스-캔버스 1:N 분리(캔버스 즐겨찾기), 노드 태그 및 검색, 노드 복제

## 개발 규칙

- 커밋 메시지: `<type>(<scope>): <설명>` 형식. type·scope는 영어, 설명과 본문은 한글. 예: `feat(web): 스테이지 색 고르기`
- 커밋 전에 `pnpm typecheck`, `pnpm lint`, `pnpm test`를 통과시킵니다.
- 업무 규칙(상태 변경, 기간, 순서)은 `nexus-canvas-web`의 `nodeRules.ts`·`todoRules.ts` 순수 함수 하나로 둡니다. 화면과 가짜 API가 같이 쓰고, 백엔드는 이 함수를 Java로 옮깁니다.

## 라이선스

[MIT](LICENSE) © 2026 HC (putcher0303)

자유롭게 쓰고, 고치고, 배포하고, 상업적으로 활용할 수 있습니다. 배포할 때 저작권 표시와 라이선스 문구만 남겨 주세요.
