# Nexus Canvas 프로젝트 구조

사내망에서 쓰는 협업 도구. 채팅과 노드(업무 단위, 티켓)를 중심으로 캔버스(칸반), 타임라인(간트·스프린트), 포커스(Todo 캘린더)를 하나로 잇는다.
이 문서는 지금 코드가 어떻게 나뉘어 있고, 데이터가 어떻게 흐르는지 정리한다. 예전 설계 문서는 `docs/nexus-canvas-web/old/`에 있다.

## 1. 저장소

| 폴더 | 내용 |
|---|---|
| `../../nexus-canvas-web` | React 웹앱. 가짜 API(MSW, `pnpm dev`)와 실제 Spring 서버 연동(`pnpm dev:server`)을 모두 지원한다 |
| `../../nexus-canvas-server` | Spring Boot 백엔드 (`domain`, `application`, `infrastructure`, `was` 구현됨, `batch` 예정) |
| `../../ai-config` | AI 도구 공용 설정 (공용·조건부·Kiro 전용) |
| `../mockup` | 초기 HTML 목업과 화면 캡처 도구 |
| `docs/` | 문서. `docs/nexus-canvas-server/`(API 명세 `backend-api.md`, 도메인 모델 `domain-model.md`, 인증 메모), `docs/nexus-canvas-web/`(이 문서, 서버 연동 확인 `api-gap.md`, `old/` = 지난 화면 명세·요구사항 초안·부품 목록), `docs/mockup/`(초기 HTML 목업) |

`.gitignore`는 공통 항목은 최상위에, 도구별 산출물(`dist/`, `coverage/`, `test-results/`)은 각 프로젝트 폴더에 둔다.

## 2. 기술 스택 (nexus-canvas-web)

| 분류 | 사용 |
|---|---|
| 실행 환경 | Node 26, pnpm 12 |
| 언어 | TypeScript 6.0 (typescript-eslint 지원 범위 때문에 6.1 미만 유지) |
| 화면 | React 19 + React Compiler(Babel 프리셋) |
| 빌드·개발 서버 | Vite 8 (rolldown) |
| 주소 | react-router 8 |
| 서버 데이터 | TanStack Query 5 |
| 실시간 통신 | `@stomp/stompjs` 7 (WebSocket STOMP) |
| 전역 화면 상태 | Zustand 5 |
| 가짜 API | MSW 3 (브라우저는 Service Worker, 테스트는 Node 서버) |
| 마크다운 | marked + DOMPurify |
| 아이콘 · 날짜 | lucide-react, date-fns |
| 테스트 | Vitest 5 + jsdom + Testing Library |
| 검사 · 정리 | ESLint 10, Prettier |

## 3. `../../nexus-canvas-web` 폴더

| 폴더 | 역할 | 예 |
|---|---|---|
| `app/` | 앱 뼈대: 시작, 주소 표, 공통 틀, 실시간 연결 | `router.tsx`(주소 표, 옛 주소 넘기기 `OLD_PATHS`), `RootLayout`, `DialogHost`, `useRealtime.ts`(STOMP 연결·구독), `shell/`(사이드바·상단 바·검색·명령 창·미리보기 패널·작은 창·알림 벨·`PushNotice`), `dev/`(부품 미리보기 `/dev/preview`, 개발 모드만) |
| `design/` | 화면 부품. 업무 내용을 모르고 모양만 담당 | `Button`, `Modal`, `Select`, `DatePicker`, `inputs`, `display`(아바타·배지·진행률), `choice`(칩·세그먼트), `toast`, `LogoMark`, `tokens.css`(색·간격 변수) |
| `domain/` | 데이터 모델 · 규칙 · 서버 통신 · 변환 | `types.ts`, `wire.ts`(서버 DTO ↔ 화면 모델 변환), `api.ts`(조회 훅·Query 키), `auth.ts`, `realtime.ts`(STOMP 이벤트 캐시 반영), `nodeRules.ts`·`rankKey.ts`·`todoRules.ts`(규칙 순수 함수), `chat.ts`·`spaces.ts`·`stageSave.ts`(쓰기 동작), `cache.ts`, `statusColors.ts`, `spaceColor.ts`, `users.ts`, `messages.ts`, `dueSoon.ts` |
| `features/` | 화면·기능 단위 | `home`(허브·`DueSoonCard`), `chat`, `calendar`(포커스), `kanban`(캔버스), `schedule`(타임라인), `spaces`(스페이스·휴지통 `TrashDialog`), `notifications`, `node`(노드 미리보기·상세·이동 대화상자·접속 표시 `PresenceLabel`), `todo`, `files`(첨부), `auth`(로그인·가입·처음 실행·외부 계정 선택) |
| `shared/` | 여러 기능이 같이 쓰고 앱 동작을 아는 것 | `Markdown`·`renderMarkdown`·`MarkdownEditor`, `contextMenu`, `openThread`·`openRoom`, `presenceSignal`(노드 이동·편집 신호), `ActionHint`, `Splitter` |
| `hooks/` | 화면과 무관한 일반 훅 | `useSplitter`, `useScrollMemory`, `useComposition`(한글 조합 중 Enter 무시), `usePointerDrag` |
| `stores/` | 전역 화면 상태 (Zustand) | `ui`(현재 스페이스·사이드바), `dialogs`, `mini`(작은 창), `palette`, `presence`(다른 사람 이동·편집 중), `viewState`(화면별 마지막 상태) |
| `mocks/` | 가짜 API와 시드 데이터 | `handlers.ts`(조회·인증), `mutations.ts`(노드·포커스·스페이스·스프린트 쓰기), `chatMutations.ts`, `activity.ts`, `files.ts`, `seed/` |
| `test/` | 테스트 준비 | `setup.ts`(MSW·초기화), `render.tsx`(`renderRoute`) |

**가져다 쓰는 방향:** `app → features → shared → domain · design · hooks · stores`. 아래 층은 위 층을 모른다(`domain`, `design`은 `features`를 import하지 않는다).

**`design`과 `shared`:** `design`은 다른 앱에 가져가도 되는 부품, `shared`는 이 앱을 아는 공용 부품(예: `Markdown`은 `#NX-104`를 노드 칩으로 바꾼다).

**어긋난 곳 (정리 후보):** `design/userTags.ts`는 `User`를 알아 `shared`에 가깝다. `shared/Splitter`는 `design`에 가깝다. `features/files`는 채팅·노드가 같이 쓰는 기능이라 `shared`에 가깝다. 타임라인이 캔버스의 `FAMILY_COLORS`를 가져다 쓴다. 화면 코드에 직접 만든 `<button>`(칩·접기 머리 등)이 많아 공용 부품으로 모을 여지가 있다.

## 4. 화면과 주소

| 메뉴 | 주소 | 코드 | 예전 주소 |
|---|---|---|---|
| 허브 | `/` | `features/home/HomePage` | |
| 채팅 | `/chat/:roomId?` | `features/chat/ChatPage` | |
| 포커스 (할 일 캘린더) | `/focus` | `features/calendar/CalendarPage` | `/calendar` |
| 캔버스 (칸반) | `/canvas` | `features/kanban/KanbanPage` | `/kanban`, `/board` |
| 타임라인 (간트·스프린트) | `/timeline` | `features/schedule/SchedulePage` | `/schedule` |
| 알림 | `/notifications/:tab?` | `features/notifications/NotificationsPage` | |
| 스페이스 | `/spaces` | `features/spaces/SpacesPage` | `/projects` |
| 노드 상세 | `/nodes/:nodeId` | `features/node/NodePage` | |
| 로그인 | `/login` | `features/auth/LoginPage` | |
| 가입 | `/signup` | `features/auth/SignupPage` | |
| 처음 실행 (관리자 설정) | `/setup` | `features/auth/SetupPage` | |
| 외부 계정 연결 선택 | `/login/select` | `features/auth/SelectAccountPage` | |

핵심 타입과 스페이스 폴더(`Space`, `Stage`, `Focus`, `features/spaces/`)는 새 이름으로 통일되었고, 일부 화면 폴더·컴포넌트(`KanbanPage`, `CalendarPage`, `SchedulePage`, `features/todo/`, `Activity`)는 옛 이름을 유지하고 있다. 예전 주소는 뒤의 `?tab=` 같은 값을 유지한 채 새 주소로 넘어간다.

## 5. 데이터 흐름

```
화면(features) ── 조회 훅 useNodes()·useChannels()… ──▶ domain/api.ts (+ wire.ts) ── fetch /api/… ──▶ 가짜 API(mocks) 또는 Spring
      │                                                       ▲
      └── 쓰기 동작 useNodeActions()·useChatActions() ────────┘  (낙관적 갱신 → 응답으로 캐시 교체)
실시간: Spring STOMP(/ws/nexus, /user/queue/events) ──▶ app/useRealtime.ts ──▶ domain/realtime.ts ──▶ TanStack Query 캐시 · presence 스토어
```

- **조회:** 화면은 `fetch`를 직접 쓰지 않고 `domain/api.ts`의 훅만 쓴다. Query 키는 `qk` 한곳에서 관리한다(무효화·실시간 갱신이 같은 키를 쓴다). 서버 DTO ↔ 화면 모델 변환은 `domain/wire.ts` 한곳에서 맡는다.
- **쓰기:** `features/node/useNodeActions`, `domain/chat.ts`, `domain/spaces.ts` 등이 먼저 캐시를 고치고(낙관적 갱신), 서버 응답으로 바꾼다. 실패하면 되돌리고 토스트로 알린다. 늦게 온 옛 조회가 덮어쓰지 않게 `cancelQueries`를 먼저 부른다.
- **규칙은 한 벌:** 상태 변경·기간·순서 규칙은 `domain/nodeRules.ts`, `domain/rankKey.ts`, `domain/todoRules.ts`의 순수 함수다. 화면(낙관적 갱신)과 가짜 API가 같은 함수를 쓰고, 백엔드(`NodeGraph`, `RankKey`, `FocusFactory`)가 같은 규칙을 구현한다.
- **쓰기 응답:** 바뀐 노드 전부(다시 열린 상위, 순서가 바뀐 형제 포함)를 돌려주고, 프론트는 `domain/cache.ts`의 `patchNodes`로 그대로 합친다.
- **화면 상태:** 서버 데이터가 아닌 것(현재 스페이스, 열린 대화상자, 작은 창, 실시간 접속 표시, 화면별 마지막 필터·스크롤)은 `stores/`에 둔다. `useViewState('화면:항목', 기본값)`로 화면을 오가도 보던 상태가 남는다.
- **API 명세:** 실제 서버·웹·MSW가 공유하는 API는 `../nexus-canvas-server/backend-api.md`에 정리되어 있다. `pnpm dev:server`(`.env.server`의 `VITE_MOCK=off`)로 실행하면 MSW를 끄고 실제 Spring 서버(`/api`·`/ws`)에 붙는다.

## 6. 여러 화면이 같이 쓰는 흐름

| 흐름 | 한곳 | 내용 |
|---|---|---|
| 노드 열기 | `useNodeActions().open` | 노드 미리보기 패널. 노드 상세는 `/nodes/:id` (화면에는 번호 `key`, 주소·API는 내부 `id`) |
| 노드 우클릭 메뉴 | `features/node/nodeMenu.ts` + `shared/contextMenu` | 어디서 우클릭해도 같은 메뉴 (상위 노드 바꾸기·삭제 포함) |
| 스레드 열기 | `shared/openThread.ts` | 채팅 화면이면 옆 패널, 아니면 작은 창. 열기만으로는 스레드를 만들지 않고 [스레드 시작하기]에서 만든다 |
| `#` 노드 · `@` 멤버 메뉴 | `features/chat/useMention.ts` + `MentionMenu` | 채팅 입력창과 스레드·작은 창 입력창이 같이 쓴다. 저장은 `#[NX-104](id)` · `@[이름](id)` 형식 |
| 마크다운 | `shared/renderMarkdown.ts` | marked로 바꾸고 DOMPurify로 거른다. `#NX-104`는 노드 칩, `@이름`은 멘션. 원문 HTML과 이미지는 보이지 않는다 |
| 첨부 파일 | `features/files/` | XHR로 진행률. 끌어다 놓기·붙여넣기·버튼. 이미지만 썸네일, 나머지는 확장자 아이콘. 최대 100MB |
| 대화상자 | `stores/dialogs` + `app/DialogHost` | `openDialog('nodeCreate', …)`처럼 어디서든 연다 |
| 실시간 접속 표시 | `shared/presenceSignal.ts` + `stores/presence.ts` | 노드 끌기(`MOVE`)·설명 편집(`EDIT`) 시 STOMP로 알리고, 다른 사람 작업 중 표시 |
| 사용자 태그 | `design/userTags.ts` | 첫 태그가 대표 태그. 고르는 곳은 3개, 아바타 아래는 대표 태그 하나 |
| 스테이지 색 | `domain/statusColors.ts` | 캔버스 스테이지·카드·간트 막대가 같은 색 |

## 7. 가짜 API (MSW)

- 브라우저: `pnpm dev`일 때 `src/main.tsx`가 Service Worker(`public/mockServiceWorker.js`)를 켠다. 배포 빌드와 `pnpm dev:server`(`VITE_MOCK=off`)에서는 켜지지 않는다.
- 테스트: `test/setup.ts`가 같은 `handlers`로 Node 서버를 켜고, 테스트가 끝날 때마다 데이터를 처음 상태로 되돌린다(`resetStore`, `resetChat`, `resetActivity`, `resetUsers`, `resetFiles`).
- 데이터는 메모리에만 있다. 새로고침하면 시드 데이터(`mocks/seed/`)로 돌아가고, 올린 파일도 사라진다.
- 가짜 API의 로그인 사용자는 `u1`(`probe`, 프로브, 관리자)로 고정이다.

## 8. 명령 (nexus-canvas-web)

| 명령 | 언제 | 하는 일 |
|---|---|---|
| `pnpm dev` | 개발 중 (단독) | http://localhost:5173, 가짜 API(MSW)로 동작. 고치면 바로 반영 |
| `pnpm dev:server` | 개발 중 (연동) | http://localhost:5173, MSW를 끄고 실제 Spring 서버(`/api`·`/ws`)에 프록시 연결 |
| `pnpm test` | 커밋 전 | 전체 테스트 한 번 (`vitest run`). 결과는 터미널과 `test-results/junit.xml` |
| `pnpm test:watch` | 개발 중 | 저장할 때마다 관련 테스트 다시 |
| `pnpm typecheck` | 커밋 전 | 타입 검사 (`tsc -b`). 테스트는 타입을 검사하지 않으므로 따로 돌린다 |
| `pnpm lint` | 커밋 전 | ESLint |
| `pnpm build` | 배포 전 | 타입 검사 + `dist/` 만들기 |
| `pnpm preview` | 배포 직전 | `dist/`를 그대로 띄운다(포트 4173). 가짜 API가 꺼져 있어 데이터는 비어 있다. 빌드를 다시 하지 않으면 옛 화면이 보인다 |

## 9. 테스트

- 이름에 `.test.`가 들어간 파일(`*.test.ts`, `*.test.tsx`)을 vitest가 찾아 돌린다.
- 순수 함수 테스트(`nodeRules.test.ts`, `statusColors.test.ts` 등)는 값만 비교한다. 화면 테스트는 `renderRoute('/canvas')`로 실제 주소 표를 띄우고 Testing Library로 사람처럼 누른다.
- 이 PC는 jsdom이 느려 `findBy` 대기 10초, 테스트 하나 30초, worker 4개로 묶어 둔다. 전체가 2~5분 걸린다.
- jsdom에는 `ResizeObserver`, `elementFromPoint`가 없어서 끌기는 테스트하지 않는다. 첨부 테스트는 업로드 요청을 빼고 화면 흐름만 본다(`attach.test.tsx`).

## 10. 작업 규칙

- 커밋: `<type>(<scope>): <설명>`. type·scope는 영어, 제목과 본문은 한글. 예: `feat(web): 컬럼 색 고르기`
- 커밋 전에 `typecheck`, `lint`, `test`를 통과시킨다.
- Windows는 파일 이름 대소문자를 구분하지 않는다. `markdown.ts`와 `Markdown.tsx`처럼 대소문자만 다른 이름을 만들지 않는다.
- 사내망: 인증서 검사를 끈다(`pnpm-workspace.yaml`의 `strictSsl: false`).
- 현재 0~6단계(기반·UI·도메인·앱 틀·화면·채팅·Spring 백엔드 REST/STOMP/인증 연동)까지 구현되었으며, 남은 연동·확인 항목은 `api-gap.md`, 추가 개발건은 `nexus-canvas-server/README.md`에 관리한다.
