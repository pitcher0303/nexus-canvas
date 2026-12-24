# 08. 일정관리 (간트 · 스프린트)

간트와 스프린트 보드는 같은 데이터(노드 `start`·`due`)를 두 가지로 봅니다. 한쪽에서 바꾸면 다른 쪽과 칸반·캘린더에 바로 반영됩니다.

```
<SchedulePage>
  <ScheduleTitleBar/>      탭: 간트 / 스프린트 · (스프린트) 대표 노드만/전체 노드 · [모두 펼치기] / [스프린트 추가]
  <GanttView/> | <SprintBoardView/>
```

## GanttView
| 컴포넌트 | Props | 동작 |
|---|---|---|
| `GanttToolbar` | — | 보기 범위(2주 · 6주 · 3개월 · 프로젝트 전체 · 직접 지정 시작~끝), 내 담당(표시 안 함 · 강조 · 내 것만 진하게), [새 대표 노드] |
| `GanttTree` (왼쪽) | `rows` | 행 = `NodeTarget(ganttRow)`. 들여쓰기 가이드(가족 색), 펼치기, 하위 수, 담당. **위아래로 끌어 순서 변경, 다른 그룹 행 위에 놓으면 그 상위 아래로**. 자기 하위 안으로는 금지(빨간 표시). 맨 아래 [+ 새 대표 노드] |
| `GanttTimeline` (오른쪽) | `from; to; dayWidth` | 가로 스크롤. 하루 폭 = (화면 가로 − 왼쪽 목록) ÷ 날짜 수, 최소 10px. 창 크기·사이드바 변경 시 다시 계산 |
| `SprintBand` | `sprints` | 맨 위 스프린트 띠(현재 스프린트 진하게). 우클릭 = `SprintMenu` |
| `DayHeader` | `days; dayWidth` | 오늘 빨강, 주말 흐리게, 폭이 좁으면 월요일과 1일만 표시 |
| `GanttRow` | `node` | 빈 곳 우클릭 = NodeContextMenu |
| `GanttBar` | `node` | `NodeTarget(ganttBar)`. 끌기 = 일정 이동(하위 함께), 오른쪽 끝 = 마감, 더블클릭 = `NodePeriodDialog`, 클릭 = 미리보기. 시작이 다른 스프린트로 넘어가면 토스트. 상위 노드는 양끝 꺾쇠 요약 막대 + 진행률, 제목은 막대 오른쪽 |
| `GanttNoDate` | `node` | "일정 없음 · 눌러서 기간 지정" |
| `GroupBox` | `parent; rows` | 펼친 상위의 하위 행만 점선 상자로 감쌈, 라벨은 아래 테두리("NX-101 하위 5개 · 기간") |
| `TodayLine` | | 범위 안일 때만 |
| 빈 영역 우클릭 | | 누른 위치 날짜로 시작하는 "새 대표 노드" |

- 내 담당 강조: 막대 주황 테두리 + '나', 왼쪽 행 주황 띠. "내 것만 진하게"면 나머지를 흐리게.
- 펼침 상태는 칸반과 공유(`ui.expanded`).

## SprintBoardView
| 컴포넌트 | 동작 |
|---|---|
| `SprintFilterBar` | [연결선], `FamilyFocusChip` (칸반과 같은 가족 강조) |
| `SprintColumn` | 백로그 + 스프린트별 컬럼. 머리: 이름, 진행 중 표시, 기간, 개수, 진행률, ⋯ = `SprintMenu`. **드롭 대상**: 기간을 유지한 채 시작일을 스프린트 시작으로(하위 함께), 백로그면 일정 비움, 일정 없던 노드는 5일짜리로 배정 |
| `NodeCard`, `FamilyLines` | 칸반 것을 그대로 사용 |
| `SprintMenu` | 이름·기간 편집 · 스프린트 삭제… |
| `SprintEditDialog` | 이름, 시작, 종료 |
| `SprintDeleteDialog` | 속한 노드 N개를: 일정 그대로(스프린트 밖) / 다음 스프린트로 옮기기 / 백로그로 |
