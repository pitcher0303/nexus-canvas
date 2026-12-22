# 07. 칸반

## KanbanPage 구조
```
<KanbanPage>
  <StickyHeader>                     스크롤해도 위에 고정
    <KanbanTitleBar/>                보기: 대표 노드만/전체 노드 · 묶어 보기: 상태/담당자별/대표 노드별 · 컬럼 관리 · 새 노드
    <KanbanFilterBar/>
  <BoardScroller>                    가로 스크롤 영역 (연결선 SVG가 이 안에 그려진다)
    <FamilyLines/>                   전체 노드 보기 + 연결선 켬
    <Board/> 또는 <SwimLanes/>
```

## 컴포넌트
| 컴포넌트 | Props | 동작 |
|---|---|---|
| `KanbanFilterBar` | `filter: KanbanFilter` | 번호·제목 검색, 담당자(여러 명), 우선순위, 마감(지남·7일 이내·없음), 스프린트(백로그 포함), 대표 노드, "필터 N개 지우기", [연결선] 토글, `FamilyFocusChip` |
| `Board` | `statuses; nodes` | 상태 컬럼 가로 배치 |
| `StatusColumn` | `status; nodes; laneKey?` | 머리(색 점, 이름, 개수, 완료 컬럼 표시), 비었을 때 "여기로 끌어 놓기". **드롭 대상** |
| `SwimLanes` | `by: 'assignee' \| 'family'` | 행 = 담당자 / 대표 노드, 열 = 상태. 행 접기. 담당자 행으로 옮기면 담당자도 변경 |
| `NodeCard` | `node; expandable` | 아래 표 |
| `SubRowList` | `parentId; depth` | 대표 노드만 보기에서 카드를 펼친 하위 트리. 행마다 `NodeTarget(subRow)`, 끌기 가능 |
| `ColumnManagerDialog` | `projectId` | 이름 변경 · 추가 · 삭제(이름 비우기 → 첫 컬럼으로 이동) · 완료 컬럼 지정 |

## NodeCard
- `NodeTarget(card)` 포함: 클릭 = 미리보기, 우클릭 = NodeContextMenu, 끌기 = 컬럼 이동.
- 왼쪽 띠 = 상태 색(대표 노드만 보기) / 가족 색(전체 노드 보기).
- 전체 노드 보기: 위쪽 `FamilyTag`("NX-101 › NX-103 상위 제목" 또는 "대표 노드 · 하위 N개"). 누르면 가족 강조 고정.
- 대표 노드만 보기: 오른쪽 위 핀 버튼(가족 강조 고정).
- 본문: 번호, 우선순위, 제목, 진행률(하위가 있으면), 담당자, `DueLabel`, [하위 N 펼치기].
- 강조 상태 클래스: `inFamily`(진하게 빛남) · `inFocus`(고정 가족, 다른 가족 hover 중 흐리게) · `isRoot`('대표' 표시).

## FamilyLines (상위 → 하위 연결선)
- 카드 위를 지나가지 않는다: 카드 옆 → 컬럼 사이 틈 → (먼 컬럼이면 보드 위 통로) → 대상 컬럼 틈 → 하위 카드 옆.
- 상위 쪽 = 흰 점, 하위 쪽 = 화살표. 점선이 상위 → 하위로 흐른다(애니메이션).
- 완료된 하위로 가는 선 = 회색 점선, 움직이지 않음.
- 강조 중이면 그 가족 선만 진하게, 나머지는 거의 숨김.
- 카드 위치는 렌더 후 측정(`ResizeObserver` + 스크롤 영역 기준 좌표). 보드 위쪽에 통로용 여백 30px.

## 드래그
- `usePointerDrag` (10-hooks-stores.md). 끌면 카드 복제본이 커서를 따라오고 놓을 컬럼이 강조, 가장자리에서 자동 스크롤.
- 놓으면: 상태 변경(+ 재오픈 규칙), 담당자 행이면 담당자 변경, 놓은 카드에 튀는 애니메이션.
- 끈 직후의 클릭(미리보기 열림)은 무시한다.
