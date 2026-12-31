// KanbanPage (docs/nexus-canvas-web/old/react-spec/07-kanban.md): 고정 머리(보기·묶어 보기·스테이지 관리·새 노드 + 필터) + 보드
import { Columns3, Plus } from 'lucide-react'
import { useState } from 'react'
import { useViewState } from '@/stores/viewState'
import { Button } from '@/design/Button'
import { SegmentedControl } from '@/design/choice'
import { EmptyState } from '@/design/display'
import { toast } from '@/design/toast'
import { useNodes, useSpaces, useSprints, useUsers } from '@/domain/api'
import { descendantsOf, isDone, rootOf, rootsOf } from '@/domain/nodeRules'
import { useNodeActions } from '@/features/node/useNodeActions'
import { statusColor } from '@/features/node/useNodeInfo'
import { SpaceKey } from '@/features/spaces/SpaceKey'
import { useUiStore } from '@/stores/ui'
import { CardBoard, type BoardColumn, type BoardLane } from './CardBoard'
import { ColumnManagerDialog } from './ColumnManagerDialog'
import { KanbanFilterBar } from './KanbanFilterBar'
import { emptyFilter, matches, scrollToCard } from './kanbanFilter'
import s from './kanban.module.css'

type GroupBy = 'status' | 'assignee' | 'family'
/** 담당자별 묶음의 "담당자 없음" 줄 키 (사용자 ID와 겹치지 않는 값) */
const NO_ASSIGNEE = '-'

export function KanbanPage() {
  const pid = useUiStore((st) => st.currentSpaceId)
  const space = (useSpaces().data ?? []).find((p) => p.id === pid)
  const nodes = useNodes(pid).data ?? []
  const sprints = useSprints(pid).data ?? []
  const users = useUsers().data ?? []
  const actions = useNodeActions()
  // 보던 상태는 다른 메뉴에 갔다 와도 유지
  // 처음에는 전체 노드 (루트 노드만 보기는 하위가 루트 카드 안에 묶여 스테이지가 한눈에 안 보인다)
  const [mode, setMode] = useViewState<'root' | 'all'>('kanban:mode', 'all')
  const [groupBy, setGroupBy] = useViewState<GroupBy>('kanban:groupBy', 'status')
  const [filter, setFilter] = useViewState('kanban:filter', emptyFilter())
  const [lines, setLines] = useViewState('kanban:lines', true)
  const [columns, setColumns] = useState(false)
  if (!space) return <div className={s.page}><div className={s.sticky}><h1>캔버스</h1></div><EmptyState text="스페이스를 불러오는 중…" /></div>

  const roots = rootsOf(nodes, space.id)
  // 카드 순서 = 트리 순서 (루트 노드 → 그 하위들)
  const order = new Map(roots.flatMap((r) => [r, ...descendantsOf(nodes, r.id)]).map((n, i) => [n.id, i]))
  const visible = (mode === 'root' ? roots : nodes)
    .filter((n) => matches(n, filter, { nodes, sprints, done: isDone(space, n), users }))
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
  const members = users.filter((u) => space.members.includes(u.id))
  const cols = (list: typeof visible): BoardColumn[] => space.stages.map((st) => ({
    key: st.id, title: st.name, color: statusColor(space, st.id), done: st.done, nodes: list.filter((n) => n.stageId === st.id),
  }))
  const lanes: BoardLane[] = groupBy === 'status' ? [{ key: '', title: '', columns: cols(visible) }]
    // 담당자별: 멤버마다 한 줄 + 맨 아래 "담당자 없음"(안 정했거나 멤버가 아닌·퇴사한 담당자). 여기로 끌면 담당자를 비운다
    : groupBy === 'assignee' ? [
      ...members.map((u) => ({ key: u.id, title: u.name, columns: cols(visible.filter((n) => n.assigneeId === u.id)) })),
      { key: NO_ASSIGNEE, title: '담당자 없음', columns: cols(visible.filter((n) => !members.some((u) => u.id === n.assigneeId))) },
    ]
    : roots.map((r) => ({ key: r.id, title: `${r.key} ${r.title}`, columns: cols(visible.filter((n) => rootOf(nodes, n.id)?.id === r.id)) }))

  const onDrop = (id: string, stageId: string, lane: string) => {
    const n = nodes.find((x) => x.id === id)
    if (!n) return
    const stageChanged = n.stageId !== stageId
    if (stageChanged) void actions.setStage(id, stageId)
    let assigneeChanged = false
    if (groupBy === 'assignee' && lane === NO_ASSIGNEE) { if (n.assigneeId) { assigneeChanged = true; void actions.update(id, { assigneeId: null }) } }
    else if (groupBy === 'assignee' && lane && lane !== n.assigneeId) { assigneeChanged = true; void actions.update(id, { assigneeId: lane }) }
    // 루트 노드만 보기: 하위 노드는 스테이지·담당자가 바뀌어도 루트 카드 안(루트의 컬럼·줄)에 그대로 있어서
    // 옮겨진 것처럼 안 보인다. 카드 안 줄에 바뀐 값이 보이고, 전체 노드 보기로 바로 가서 확인할 수 있게 알려 준다
    const root = n.parentId ? rootOf(nodes, n.id) : null
    if (mode === 'root' && root && (stageChanged || assigneeChanged)) {
      toast(`${n.key}은(는) 하위 노드라 ${root.key} 카드 안에 그대로 보여요`, {
        action: { label: '전체 노드로 보기', run: () => { setMode('all'); window.setTimeout(() => scrollToCard(id), 80) } },
      })
    }
  }

  return (
    <div className={s.page}>
      <div className={s.sticky}>
        <div className={s.titleBar}>
          <h1>캔버스</h1><span className={s.sub}><SpaceKey space={space} /></span>
          <span style={{ flex: 1 }} />
          <SegmentedControl label="보기" value={mode} onChange={setMode} items={[['root', '루트 노드만'], ['all', '전체 노드']]} />
          <SegmentedControl label="묶어 보기" value={groupBy} onChange={setGroupBy} items={[['status', '상태'], ['assignee', '담당자별'], ['family', '루트 노드별']]} />
          <Button size="sm" icon={Columns3} onClick={() => setColumns(true)}>스테이지 관리</Button>
          <Button size="sm" variant="primary" icon={Plus} onClick={() => actions.addRoot(undefined, space.id)}>새 노드</Button>
        </div>
        <KanbanFilterBar filter={filter} onChange={setFilter} members={members} sprints={sprints} roots={roots}
          lines={mode === 'all' ? { on: lines, toggle: () => setLines(!lines) } : undefined} />
      </div>
      <CardBoard space={space} nodes={nodes} roots={roots} mode={mode} lanes={lanes} lines={lines} onDrop={onDrop} scrollKey="kanban" />
      {columns && <ColumnManagerDialog space={space} onClose={() => setColumns(false)} />}
    </div>
  )
}
