# 04. 노드

## NodeTarget — 노드를 보여 주는 모든 요소의 래퍼
```ts
interface NodeTargetProps {
  nodeId: string;
  as?: 'div' | 'button' | 'a';
  context: 'card' | 'subRow' | 'ganttBar' | 'ganttRow' | 'calendarBar' | 'chip' | 'tree' | 'list';
  onPrimary?: () => void;     // 기본: 미리보기 열기
  children: ReactNode;
}
```
- 우클릭 → `NodeContextMenu`, 호버 → `ActionHint`(context별 안내), 클릭 → `onPrimary`.
- 쓰는 곳: 칸반·스프린트 카드와 하위 행, 간트 막대·왼쪽 행, 캘린더 막대·일정, `NodeChip`, 미리보기·상세의 트리, 홈 목록, 채팅 오른쪽 목록, Todo 행의 노드 번호.

| context | 호버 안내 |
|---|---|
| card / subRow | 클릭 상세 · 끌기 다른 컬럼·스프린트로 이동 · 우클릭 메뉴 |
| ganttBar | 클릭 상세 · 끌기 일정 이동(하위 함께) · 오른쪽 끝 끌기 마감 변경 · 더블클릭 기간 편집 · 우클릭 메뉴 |
| ganttRow | 끌기 순서·상위 노드 변경 · 우클릭 메뉴 |
| calendarBar | 클릭 상세 · 끌기 날짜 이동 · 우클릭 메뉴 |
| chip / tree / list | 클릭 상세 · 우클릭 메뉴 |

## NodeContextMenu
| 항목 | 동작 (`useNodeActions`) |
|---|---|
| 노드 상세 | `peek.open(node)` |
| 노드 스레드 열기 | `openThread(node.id)` |
| Todo로 추가… | `TodoQuickAdd({ title: node.title, nodeIds: [node.id] })` |
| 기간 편집 | `NodePeriodDialog` |
| 완료로 표시 / 다시 열기 | 상태 변경 + 재오픈 규칙 + 토스트 |
| ○○ 가족 강조 고정 / 해제 | `familyFocus.toggle(rootId)` |
| ─ 하위 노드 추가 | `NodeCreateDialog({ parentId: node.id })` |
| 위에 / 아래에 노드 추가 | 같은 상위로 만들고 순서를 node 앞/뒤로 |
| 새 상위 노드로 묶기 | 같은 상위로 새 노드를 만들고 node를 그 아래로 |

새로 만든 노드에 기간이 없으면 기준 노드의 기간을 물려받는다.

## 다이얼로그
| 컴포넌트 | Props | 내용 |
|---|---|---|
| `NodeCreateDialog` | `title?; parentId?; desc?; onCreated?` | 제목, 상위(트리 선택, "없음 = 대표"), 담당자, 상세(`MarkdownEditor`). 완료된 상위를 고르면 재오픈 안내 |
| `NodePeriodDialog` | `nodeId` | 시작·마감, "하위 노드도 같은 만큼 이동". 시작 > 마감이면 마감을 시작으로 보정, 스프린트가 바뀌면 토스트 |
| `NodeDescDialog` | `nodeId` | `MarkdownEditor` 큰 창 |

## NodePeek (미리보기 패널 내용)
```
<NodePeek nodeId>
  <PeekHeader>     프로젝트 키 › 상위 경로(누르면 이동) › 노드 ID · [Todo로 추가] [⋯ 노드 메뉴] [전체 화면]
  <h2 제목/>
  <NodeMetaGrid>   상태(색 있는 선택) · 담당자 · 우선순위 · 기간(시작→마감 날짜 입력, 일수) · 스프린트
  <NodeDesc>       마크다운 + 편집 버튼
  <NodeLineage>    대표 노드부터 전체 가족 트리, 현재 노드 강조, 행 = NodeTarget(tree), [+ 하위 추가]
  <LinkedConversations>  이 노드가 언급·첨부된 메시지. 누르면 채팅 원글로 이동·강조. [스레드] = openThread
  <ActivityList limit=5/> + <CommentBox/>
```

## NodePage (`/nodes/:nodeId`, 전체 화면)
- 위: `BackButton`(어디서 왔는지 기억해 "칸반으로 돌아가기"), 빵부스러기(프로젝트 › 상위들 › 현재).
- 왼쪽: 제목 + 상태 배지, `NodeDesc`, `SubNodeTree`(접기·펼치기·완료 체크·행마다 + 하위 추가·진행률), 활동·대화 기록(채팅 기록은 "○○에서 원글 보기").
- 오른쪽: 상태·담당자·우선순위·시작·마감 입력, 스프린트(자동), 상위 노드, 연결된 Todo(`TodoRow`), [Todo로 추가…].

## 가족 강조 (칸반·스프린트 공용)
- `familyFocus: rootId | null` (전역). 대표 노드만/전체 노드 보기를 바꿔도 유지.
- 강조 중: 같은 가족 카드는 천천히 빛나고, 대표 노드에는 '대표' 표시. 다른 카드는 흐리게.
- 다른 가족에 마우스를 올리면 그 가족이 진하게, 고정된 가족은 한 단계 더 흐리게 남는다.
- `FamilyFocusChip`: "NX-101 강조 중 · [대표 노드로 이동](스크롤 + 깜빡임) · ×".
