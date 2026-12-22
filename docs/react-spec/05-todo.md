# 05. Todo

## TodoTarget — Todo를 보여 주는 모든 요소의 래퍼
```ts
interface TodoTargetProps { todoId: Id; context: 'row' | 'calendarCell' | 'calendarBar' | 'palette'; children: ReactNode }
```
- 우클릭 → `TodoContextMenu`, 호버 → "클릭 상세 · 체크 완료 · 끌기 날짜 이동 · 우클릭 오늘로 옮기기·연결 노드·삭제", 클릭 → `TodoPeek`.

## 컴포넌트
| 컴포넌트 | Props | 동작 |
|---|---|---|
| `TodoRow` | `todo` | 두 줄: [체크] 제목 / 날짜(기간이면 `3/14~3/17`) · 연결 노드 번호(최대 3 + `+N`). 좁은 곳에서도 제목이 세로로 쪼개지지 않게 제목 줄을 우선한다 |
| `TodoQuickAdd` | `{ title?; nodeIds?; date? }` | **Todo를 만드는 유일한 창.** 할 일, 시작일·종료일(비우면 하루), 빠른 날짜(오늘·내일·이번 주 금요일), 연결 노드(`NodePicker`). 제목의 `#노드ID`도 연결로 인식 |
| `TodoInlineAdd` | `date` | 캘린더 일정 패널의 한 줄 입력(Enter = 추가) + [기간·노드 지정] 버튼 → `TodoQuickAdd` |
| `TodoContextMenu` | `todo` | Todo 상세 · 완료/되돌리기 · 오늘로 옮기기 · 내일로 미루기 · 연결 노드 편집… · 삭제 |
| `TodoPeek` | `todoId` | 큰 체크 + 제목 편집, 시작일·종료일(일수 표시), 연결된 노드 목록(`NodeChip` + 해제) + [노드 연결] |
| `TodoLinksDialog` | `todoId` | `NodePicker`로 연결 노드 일괄 편집 |
| `OverdueToTodayButton` | — | 밀린 Todo가 있을 때만 "밀린 N개 오늘로". 기간 Todo는 길이를 유지하고 시작일을 오늘로 |

## TodoQuickAdd를 여는 곳 (모두 같은 창)
| 위치 | 미리 채우는 값 |
|---|---|
| 노드 우클릭 "Todo로 추가…", 노드 상세·미리보기 버튼 | 제목 = 노드 제목, 연결 = 그 노드 |
| 채팅 메시지 hover "Todo" / 우클릭 | 제목 = 메시지 내용, 연결 = 메시지 속 `#노드` |
| CommandPalette "새 Todo 추가" | 없음 |
| 캘린더 날짜 칸 + , 일정 패널 [기간·노드 지정] | 날짜 = 그 날 |

채팅 입력창의 `/todo 내용`은 창 없이 바로 오늘 Todo로 추가한다.

## useTodoActions
```ts
add(input: { title; date; end?; nodeIds? }): { todo; duplicated: boolean }
toggleDone(id) · moveTo(id, date) · moveOverdueToToday() · setLinks(id, nodeIds) · remove(id)
```
