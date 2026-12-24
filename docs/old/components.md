# 공용 컴포넌트 목록 (React 전환 기준)

목업에서 여러 화면이 함께 쓰는 단위입니다. React에서는 아래 이름의 컴포넌트·훅 하나로 만들고, 화면마다 따로 만들지 않습니다.

## 노드
| React 이름 | 목업 위치 | 쓰는 곳 | 규칙 |
|---|---|---|---|
| `NodeContextMenu` | `js/node-actions.js` `NX.node.menu` | `data-node`가 붙은 모든 요소: 칸반·스프린트 카드와 하위 행, 간트 막대·행, 캘린더 막대·일정, 노드 칩, 미리보기·상세 트리, 홈 목록, 채팅 오른쪽 목록, 미리보기 ⋯ 버튼 | 항목: 상세 · 스레드 · Todo로 추가 · 기간 편집 · 완료/다시 열기 · 가족 강조 고정 · 하위/위/아래/상위로 묶기 |
| `useNodeActions` | `NX.node.add`, `NX.node.ops` | 위 메뉴, 간트 버튼·빈 곳 우클릭 | 새 노드는 기준 노드의 기간을 물려받음 |
| `NodePeriodDialog` | `NX.node.periodModal`, `NX.setPeriod` | 메뉴, 간트 더블클릭, "일정 없음" 버튼, 미리보기·상세 날짜 입력 | 시작 > 마감이면 자동 보정, 하위 함께 이동 선택 |
| `NodeCreateDialog` | `NX.ui.openCreateTicket` | 상단 + 버튼, 채팅 #·/명령, 메시지 우클릭, 노드 추가 메뉴 | 제목 + 상위 + 담당자 + 마크다운 상세 |
| `NodePeek` | `js/peek.js` | 노드 링크 클릭 전부 | 너비 손잡이, 가족 트리, 연결된 대화 |
| `NodePicker` | `NX.ui.nodePicker` | Todo 추가·연결 편집 | 검색 + 여러 개 선택 |
| `NodeChip`, `StatusBadge`, `DueLabel`, `ProgressBar` | `js/ui.js` | 전 화면 | |
| `FamilyFocusChip` | `NX.ui.focusChip` | 칸반, 스프린트 보드 | 고정된 대표 노드 + [대표 노드로 이동] + 해제 |

## Todo
| React 이름 | 목업 위치 | 쓰는 곳 | 규칙 |
|---|---|---|---|
| `TodoQuickAdd` | `js/todo-actions.js` `NX.ui.todoQuickAdd` | 노드 우클릭, 노드 상세·미리보기 버튼, 채팅 메시지 Todo, 캘린더 기간 추가 | 내용 + 시작~종료 + 연결 노드 여러 개, 같은 날 같은 제목은 중복 생성 안 함 |
| `TodoContextMenu` | `NX.todo.menu` | `data-todo`가 붙은 모든 요소: Todo 행, 캘린더 Todo·기간 막대 | 상세 · 완료 · 오늘로 · 내일로 · 연결 노드 편집 · 삭제 |
| `OverdueToTodayButton` | `NX.ui.overdueBtn` | 캘린더 일정 패널, 홈 오늘 할 일 | 기간 Todo는 길이를 유지하고 시작일만 오늘로 |
| `TodoRow` | `NX.ui.todoRow` | 홈, 캘린더, 노드 상세 | 체크 = 완료, 나머지 클릭 = 미리보기 |

## 레이아웃·공통
| React 이름 | 목업 위치 | 쓰는 곳 |
|---|---|---|
| `Splitter` | `js/splitter.js` `NX.ui.splitter` | 채팅↔스레드, 캘린더↔일정 패널 (미리보기 패널 손잡이도 같은 모양) |
| `ContextMenu` | `js/ctxmenu.js` | 모든 우클릭·⋯ 메뉴 |
| `Modal`, `Toast`, `MarkdownEditor`, `Markdown` | `js/ui.js`, `js/md.js` | 전 화면 |
| `RoomContextMenu` | `NX.roomMenu` | 채팅 헤더 ⋯, 대화 목록 우클릭 |
| `SprintMenu` | `NX.sprintMenu` | 스프린트 보드 컬럼 머리, 간트 스프린트 띠 |
| `ThreadPanel` | `NX.views.chat.thread(tid, room, { win })` | 채팅 옆 패널, 스레드 창 (같은 내용, 머리 버튼만 다름) |
| `MiniWindowDock`, `MiniWindow` | `js/thread-window.js` `NX.mini`, `NX.openThread`, `NX.openRoomMini` | 대화방·노드 스레드를 어디서든 작은 창으로. 여러 개 열림, 하나만 펼침, 나머지는 아래 독에 최소화. 채팅 화면에선 숨김(스레드는 옆 패널로) |
| `CommandPalette` | `js/spotlight.js` `NX.spot` | Ctrl+K · / · 범위 기호(# 노드, @ 사람·대화방, $ 메시지, ! Todo, > 명령)로 화면 가운데에서 검색. 결과 Enter = 기본 동작, → / 우클릭 / ⋯ = 결과별 동작 메뉴(작은 창으로 열기 등) |
| `PushNotice` | `NX.ui.push(title, body, link, mini)` | 채팅·스레드 알림. 누르면 작은 창으로 열림(채팅 화면에서는 그 대화로 이동) |
| `ActionHint` | `js/tip.js` | 노드·Todo·대화방·스프린트에 마우스를 올리면 클릭/우클릭/끌기로 할 수 있는 일, 버튼은 `title="제목|설명"` |

## 규칙
- 스레드 열기는 항상 `openThread(노드ID)` 하나로: 채팅 화면이면 옆 패널, 아니면 스레드 창. 채팅방으로 이동은 [채팅방에서 보기]로만.
- 여러 동작이 있는 요소는 반드시 `ActionHint`가 붙는다 (React에서는 `data-node` 대신 컴포넌트 prop).
