# nexus-canvas-web: AI 작업 안내

React 19 + TypeScript 6.0 + Vite 8 웹앱. 가짜 API(MSW, `pnpm dev`)와 실제 Spring 백엔드 연동(`pnpm dev:server`)을 모두 지원한다. 공통 규칙은 루트 `../AGENTS.md`.
구조·데이터 흐름은 `../docs/nexus-canvas-web/project-structure.md`, 서버 연동 확인·남은 항목은 `../docs/nexus-canvas-web/api-gap.md`, API 명세는 `../docs/nexus-canvas-server/backend-api.md`.

## 명령 (이 폴더에서)

| 명령 | 내용 |
|---|---|
| `pnpm dev` | 개발 서버 http://localhost:5173 (가짜 API MSW) |
| `pnpm dev:server` | 가짜 API를 끄고 실제 백엔드(`/api`·`/ws`)에 연결 (`.env.server`, 주소 변경은 `NEXUS_SERVER=...`) |
| `pnpm typecheck` | 타입 검사 (`tsc -b`). 테스트는 타입을 검사하지 않는다 |
| `pnpm lint` | ESLint |
| `pnpm test` | 전체 테스트 (직접 실행해 확인한다. 5분 넘게 걸리니 백그라운드로 돌리고 로그를 읽는다). 하나만: `pnpm test src/design/Select.test.tsx`, 이름으로: `-t "스테이지 색"` |
| `pnpm build` | 타입 검사 + 배포 빌드 |

pnpm이 `Permission denied`로 실패하면 `./node_modules/.bin/tsc -b`, `eslint .`, `vitest run`을 직접 쓴다.

## 구조 규칙

- 가져다 쓰는 방향: `app → features → shared → domain·design·hooks·stores`. 아래 층은 위 층을 import하지 않는다.
- 화면은 `fetch`를 직접 쓰지 않는다. 조회는 `domain/api.ts`의 훅, Query 키는 `qk` 한곳, 서버 DTO ↔ 화면 모델 변환은 `domain/wire.ts` 한곳.
- 쓰기는 낙관적 갱신 → 서버 응답으로 교체, 실패하면 되돌리고 토스트. 늦게 온 조회가 덮지 않게 `cancelQueries`를 먼저 부른다.
- 쓰기 응답은 바뀐 노드 전부(다시 열린 상위, 순서가 바뀐 형제 포함)이고 `domain/cache.ts`의 `patchNodes`로 합친다.
- 상태·기간·순서 규칙은 `domain/nodeRules.ts`, `domain/rankKey.ts`, `domain/todoRules.ts` 순수 함수. 화면과 가짜 API(`mocks/mutations.ts`)가 같이 쓴다.
- 서버 데이터가 아닌 화면 상태는 `stores/`. 보던 상태는 `useViewState('화면:항목', 기본값)`, 스크롤은 `hooks/useScrollMemory.ts`.

## 기능별 규칙

- 스레드 열기는 `shared/openThread.ts` 하나. **열기만으로 스레드를 만들지 않는다.** ThreadPanel의 [스레드 시작하기]에서만 `POST /threads/:nodeId`.
- `#` 노드 · `@` 멤버 메뉴는 `features/chat/useMention.ts` + `MentionMenu.tsx` 하나를 Composer·SimpleComposer가 같이 쓴다.
- 메시지 옮기기는 없다. 공유(`/messages/:id/share`, 원본 유지)와 기존 노드에 연결(`/messages/:id/links`)만 있다.
- 첨부 파일은 `features/files/`. 최대 100MB, 이미지만 썸네일, 나머지는 확장자 아이콘. 마크다운 본문에는 이미지를 보이지 않는다.
- 노드 활동(시스템 기록·댓글·언급한 대화) 가짜 API는 `mocks/activity.ts`.
- 사용자 태그: `#` 없이 저장, 최대 10개·20자, 다른 화면에는 3개 + `+N` (`design/userTags.ts`). 첫 태그 = 대표 태그.
  - 고르는 곳(멘션·검색·필터)은 3개, 읽는 곳(카드·간트)은 아바타만. 아바타 글자는 성을 뺀 이름 두 글자(`avatarText`).
  - "같은 이름이 겹칠 때만 표시" 같은 조건 로직은 쓰지 않는다. 툴팁에만 의존하지 않는다.
- 실시간(STOMP `/ws/nexus`, `/user/queue/events`): `app/useRealtime.ts` + `domain/realtime.ts`로 새 메시지·노드 변경·알림(`notification.created`)·노드 이동/편집 중 표시(`node.presence`)가 연결되어 있다. 같은 대화방 알림은 "이서연 외 2건"처럼 하나로 묶는다(`PushNotice.tsx`). 알림 설정은 아직 브라우저(`localStorage`)에만 저장한다.
- 옛 주소(`/kanban`, `/board`, `/calendar`, `/schedule`, `/projects`)는 `app/router.tsx`의 `OLD_PATHS`로 새 주소에 넘긴다.
