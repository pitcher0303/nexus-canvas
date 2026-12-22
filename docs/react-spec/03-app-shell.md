# 03. 앱 틀 (AppShell)

```
<AppShell>
  <Sidebar/>                      접기 가능, 메뉴 + 안 읽은 수 + 내 정보
  <main>
    <Topbar/>                     ProjectSwitcher · SearchButton · NewNodeButton · NotificationBell
    <Outlet/>                     각 화면
  </main>
  <PeekPanel/>                    오른쪽 미리보기 (노드 / Todo)
  <MiniWindowHost/>               작은 창 + 최소화 독
  <CommandPalette/>               가운데 검색·명령 창
  <ContextMenuHost/> <ActionHintHost/> <ModalHost/> <ToastHost/>
</AppShell>
```

## 경로
| 경로 | 화면 | 비고 |
|---|---|---|
| `/login` | LoginPage | 자체 계정 + GitLab / Keycloak OAuth |
| `/` | HomePage | 왼쪽 프로젝트 목록 + 오른쪽 선택 프로젝트 요약 |
| `/chat/:roomId?` | ChatPage | `roomId = threads` 전체 스레드, `threads-:projectId` 프로젝트 스레드, `th-:nodeId` 스레드 바로 열기 |
| `/kanban` | KanbanPage | 현재 프로젝트 |
| `/calendar` | CalendarPage | |
| `/schedule` | SchedulePage | 탭: gantt / sprint |
| `/nodes/:nodeId` | NodePage | 전체 화면 상세. 들어올 때 "○○로 돌아가기" |
| `/projects` | ProjectsPage | |
| `/notifications/:tab?` | NotificationsPage | `settings` 탭 |

## 컴포넌트
| 컴포넌트 | Props / 상태 | 동작 |
|---|---|---|
| `Sidebar` | `ui.navCollapsed` | 접으면 아이콘만(64px), `Ctrl+\`, 상태는 localStorage. 채팅 메뉴에 안 읽은 수(스레드 포함) |
| `ProjectSwitcher` | 현재 프로젝트 | 누르면 프로젝트 목록 메뉴 + "프로젝트 관리" |
| `SearchButton` | — | 상단의 검색 모양 버튼. 누르면 `CommandPalette` 열림. `# @ $` 기호와 `Ctrl K` 표시 |
| `NewNodeButton` | — | `NodeCreateDialog` |
| `NotificationBell` / `BellPopover` | 안 읽은 알림 수 | 새 알림이 오면 벨이 흔들림. 팝오버에 최근 5개 + "모든 알림 보기" |
| `PeekPanel` | `ui.peek: { kind: 'node'\|'todo'; id } \| null`, `ui.peekWidth` | 오른쪽에서 밀려 들어옴. 왼쪽 가운데 손잡이로 너비 조절(380~화면-240). Esc·바깥 클릭 닫기. 내용은 `NodePeek` / `TodoPeek` |
| `PushNotice` | `title, body, target` | 브라우저 Notification + 화면 오른쪽 아래 카드. 누르면 대화·스레드는 **작은 창**으로(채팅 화면이면 그 대화로 이동) |

## CommandPalette (검색·명령)
- 열기: `Ctrl/⌘+K` 어디서나 · 입력 중이 아닐 때 `/` · 범위 기호 `# @ $ ! >`를 바로 누르면 그 범위로 열림 · `SearchButton`.
- 범위: `#` 노드 · `@` 사람·대화방 · `$` 메시지 · `!` Todo · `>` 명령 · 없음 = 종류별 5개씩 섞어서.
- 키: `↑↓` 이동, `Enter` 기본 동작, `→`(커서가 끝일 때)·우클릭·⋯ = 결과의 동작 메뉴, `Esc` 닫기.

| 결과 | Enter | 동작 메뉴 |
|---|---|---|
| 노드 | 미리보기 | 상세 · 스레드 작은 창 · Todo로 추가 · 칸반에서 가족 강조해 보기 · 노드 화면 |
| 대화방·사람 | 작은 창으로 열기 (1:1 방은 이때 생성) | 작은 창 · 채팅에서 열기 |
| 메시지 | 그 대화를 작은 창으로 | 작은 창에서 보기 · 채팅에서 원글 보기(강조) |
| Todo | Todo 미리보기 | 완료 · 오늘로 옮기기 |
| 명령 | 실행 | — (새 노드, 새 Todo, 새 대화, 화면 이동, 프로젝트 전환, 사이드바, 밀린 할 일 오늘로 …) |

```ts
interface PaletteItem { kind: 'node'|'room'|'person'|'message'|'todo'|'command'; id: string; render: ReactNode; primary: () => void; actions?: MenuItem[] }
// 하위 컴포넌트: PaletteInput, PaletteScopes, PaletteGroup, PaletteItemRow, PaletteFooter
// 검색은 노드·Todo·대화방은 클라이언트 캐시, 메시지는 서버 검색 API (⚠ 백엔드)
```

## MiniWindowHost (작은 창)
대화방과 노드 스레드를 어느 화면에서든 그 자리에서 띄웁니다.

```ts
type MiniWin = { key: string; kind: 'room' | 'thread'; id: string };   // key = `${kind}:${id}`
// ui.mini = { wins: MiniWin[] (최대 5), active: string | null, geo: { left, top, w, h } | null }
```
| 컴포넌트 | 동작 |
|---|---|
| `MiniWindow` | 펼쳐진 창 하나. 머리 끌기 = 이동, 네 변·네 모서리 끌기 = 크기(최소 320×280), 머리 두 번 클릭 = 오른쪽 아래 기본 위치. 위치·크기는 모든 작은 창이 공유 |
| `MiniRoom` | 대화방 내용: 최근 메시지 + 간단 입력창(Enter 전송). 머리: 채팅에서 열기 · 최소화 · 닫기 |
| `ThreadPanel` (`variant="window"`) | 스레드 내용 (06-chat.md). 머리: 채팅방에서 보기 · 노드 상세 · 최소화 · 닫기 |
| `MiniDock` | 최소화된 창 막대들(오른쪽 아래 가로 배치). 안 읽은 수, 누르면 펼침, × 닫기 |

규칙
- 한 번에 하나만 펼쳐진다. 새로 열면 기존 창은 독으로 간다.
- 노드 미리보기가 열려 있으면 기본 위치를 미리보기 왼쪽으로 비킨다(사용자가 옮긴 위치가 있으면 그대로).
- **채팅 화면에서는 작은 창을 숨긴다.** 펼쳐진 스레드 창이 있으면 그 스레드를 채팅 옆 패널로 옮긴다.
- 열기 함수는 두 개만 쓴다: `openThread(nodeId)`, `openRoom(roomId, { mini: true })` (10-hooks-stores.md).

## 전역 단축키
| 키 | 동작 |
|---|---|
| `Ctrl/⌘+K`, `/`, `# @ $ ! >` | 검색 열기 |
| `Ctrl+\` | 사이드바 접기 |
| `Esc` | 메뉴 → 검색 → 모달 → 미리보기 순서로 닫기 |
