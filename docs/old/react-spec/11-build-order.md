# 11. 구현 순서 (제안)

공용 컴포넌트를 먼저 만들고, 화면은 그 위에 조립합니다. 백엔드 전에 화면을 만들기로 했으므로 1~5단계는 **목업 데이터를 그대로 옮긴 가짜 API(MSW 등)** 위에서 진행합니다. ⚠ 가짜 API 방식 확정 필요

| 단계 | 만들 것 | 끝났다고 보는 기준 |
|---|---|---|
| 0. 기반 ✅ | Vite + TS + Router + Query + Zustand, 디자인 토큰, 아이콘, 도메인 타입, 가짜 API(목업 `data*.js` 이식) | 빈 AppShell이 뜨고 경로 이동 |
| 1. 기본 UI ✅ | 02-design-system 전부 + Modal·Toast·ContextMenu·ActionHint·Splitter·Markdown | 미리보기 페이지 `/dev/preview`에서 확인 |
| 2. 공용 도메인 ✅ | `NodeTarget`, `NodeContextMenu`, `NodeCreateDialog`, `NodePeriodDialog`, `PeekPanel`+`NodePeek`, `TodoTarget`, `TodoRow`, `TodoQuickAdd`, `TodoPeek`, `useNodeActions`, `useTodoActions`, `usePointerDrag` | 재오픈·진행률·중복 Todo 규칙 단위 테스트 통과 |
| 3. 앱 틀 ✅ | Sidebar, Topbar, CommandPalette, MiniWindowHost, PushNotice | 어느 화면에서든 검색·작은 창 동작 |
| 4. 화면 ✅ | 칸반 → 일정관리 → 캘린더 → 홈 → 노드 화면 → 프로젝트 → 알림 → 로그인 | 화면별로 목업과 같은 동작(아래 체크리스트) |
| 5. 채팅 ✅ | ConversationList, RoomView, Composer, ThreadPanel, ThreadsInbox, 대화방 관리 | 메시지 → 노드 생성·첨부·Todo, 스레드 가족 보기 |
| 6. 백엔드 연동 | 가짜 API → Spring API, WebSocket 실시간 | 두 브라우저에서 메시지·노드 변경이 실시간 반영 |

## 화면별 확인 체크리스트 (목업 기준)
- 노드가 보이는 모든 곳에서 우클릭 메뉴가 같고, 호버 안내가 뜬다.
- 같은 화면에서 동작해도 스크롤이 맨 위로 튀지 않는다.
- 상세는 미리보기, 스레드는 `openThread`, 대화는 작은 창으로 열려 화면이 바뀌지 않는다.
- 한글 입력 중 Enter로 두 번 실행되지 않는다(Todo·메시지·검색).
- `prefers-reduced-motion`에서 애니메이션이 꺼진다.
- 목업 스모크 테스트(`mockup/tools/smoke-test.js`) 항목을 React 단위·화면 테스트로 옮긴다.

## 결정된 것
| 항목 | 결정 |
|---|---|
| 스타일 방식 | CSS Modules + 토큰 |
| 마크다운 | `marked` + `DOMPurify` |
| 가짜 API | MSW |
| 컴포넌트 미리보기 | 자체 미리보기 페이지 `/dev/preview` |
| 화면 테스트 | Playwright 사용 안 함(폐쇄망 설치 불가). Vitest + Testing Library로 대신한다 |
| 테스트 실행 | 테스트는 작성까지 하고, 실행은 개발자가 직접 `pnpm test`로 한다 |

## 결정이 필요한 것 (백엔드 설계 때)
| 항목 | 선택지 |
|---|---|
| 실시간 | STOMP over WebSocket / 순수 WebSocket / SSE |
| 메시지 검색 | 서버 검색 API (PostgreSQL 전문 검색) |
