# 10. 전역 상태 · 공용 훅 · 실시간

## 상태를 나누는 기준
| 종류 | 도구 | 예 |
|---|---|---|
| 서버 데이터 | TanStack Query | 프로젝트, 노드, Todo, 대화방, 메시지, 알림, 스프린트 |
| 화면 상태(여러 화면이 공유) | Zustand `useUiStore` | 아래 표 |
| 화면 상태(한 화면 안) | 컴포넌트 state / URL 쿼리 | 칸반 필터, 캘린더 보기, 간트 범위 |

### useUiStore
| 키 | 타입 | 쓰는 곳 |
|---|---|---|
| `currentProjectId` | `Id` | 상단 전환, 칸반·일정·캘린더 기준 |
| `navCollapsed` | `boolean` (localStorage) | Sidebar |
| `peek` / `peekWidth` | `{ kind, id } \| null` / `number` | PeekPanel |
| `mini` | `{ wins, active, geo }` | MiniWindowHost |
| `palette` | `{ open; query }` | CommandPalette |
| `familyFocus` | `string \| null` | 칸반, 스프린트 보드 |
| `expanded` | `Record<nodeId, boolean>` | 칸반 카드 펼침 · 간트 트리 (공유) |
| `splits` | `Record<key, number>` | Splitter (chat-thread, calendar) |
| `chatThread` | `string \| null` | 채팅 옆 스레드 패널 |
| `backTo` | `{ path; label } \| null` | NodePage 돌아가기 |

## 공용 훅
| 훅 | 시그니처 | 설명 |
|---|---|---|
| `useNodeActions` | `{ open, openThread, setStatus, setPeriod, addChild, addSibling(after), wrapInParent, addRoot(date?), move(nodeId, targetId, after), toggleFamilyFocus }` | 낙관적 갱신 + 재오픈 규칙 + 토스트. 모든 노드 메뉴·드래그가 이것만 호출 |
| `useTodoActions` | 05-todo.md | |
| `useRoomActions` | `{ openRoom(id, { mini? }), send(roomId, text, opts), leave, hide, undoLeave, invite, kick, rename, mute, markRead }` | |
| `useThreadActions` | `{ reply(nodeId, text, { alsoTo? }), close, reopen, findRoom(nodeId) }` | |
| `openThread(nodeId)` | | 채팅 화면이면 옆 패널, 아니면 작은 창 — **스레드 여는 유일한 함수** |
| `usePointerDrag` | `({ source, findTarget(x,y), onDrop, threshold=6 })` | 복제본 고스트, 대상 강조, 가장자리 자동 스크롤, 드래그 직후 클릭 무시 |
| `useContextMenu` | `open(e, items, title?)` | |
| `useActionHint` | `(ref, hint)` | `ActionHint` 내부용 |
| `useSplitter` | `(key, def, min, max)` | 너비 상태 + 손잡이 이벤트 |
| `useShortcut` | `(combo, handler, { whenTyping? })` | 입력 중 무시가 기본 |
| `useComposition` | `onEnter`에서 한글 조합 중(`isComposing`, keyCode 229) 무시 | 모든 입력창 공통 |
| `useFamilyLayout` | `(scrollerRef, nodes)` | 카드 위치 측정 → FamilyLines 경로 계산 |
| `useMotionMark` | `mark(id, effect)` | 방금 바뀐 요소에 강조·떨어짐·새 메시지 애니메이션 |

## 실시간 이벤트 (⚠ 백엔드와 확정)
| 이벤트 | 화면 반영 |
|---|---|
| `message.created` | 해당 방 목록·작은 창·스레드 갱신, 안 읽은 수, 멘션이면 `PushNotice` |
| `node.updated` / `node.created` / `node.moved` | 칸반·간트·캘린더·미리보기 캐시 갱신, 스레드 자동 종료/재개 |
| `todo.updated` | 홈·캘린더 |
| `notification.created` | 벨 흔들림, 알림함 |
| `room.membership` | 목록, 멤버 창 |
| `presence` | 온라인 점 |

탭이 모두 닫히면 브라우저 알림을 받을 수 없다(폐쇄망). 놓친 알림은 알림함, 중요 알림은 사내 메일.
