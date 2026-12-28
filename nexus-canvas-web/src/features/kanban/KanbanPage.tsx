// KanbanPage (docs/nexus-canvas-web/old/react-spec/07-kanban.md): 고정 머리(보기·묶어 보기·스테이지 관리·새 노드 + 필터) + 보드
import { Columns3, Plus } from 'lucide-react'
import { useState } from 'react'
import { useViewState } from '@/stores/viewState'
import { Button } from '@/design/Button'
import { SegmentedControl } from '@/design/choice'
import { EmptyState } from '@/design/display'
import { useNodes, useProjects, useSprints, useUsers } from '@/domain/api'
import { descendantsOf, isDone, rootOf, rootsOf } from '@/domain/nodeRules'
import { useNodeActions } from '@/features/node/useNodeActions'
import { statusColor } from '@/features/node/useNodeInfo'
import { ProjectKey } from '@/features/projects/ProjectKey'
import { useUiStore } from '@/stores/ui'
import { CardBoard, type BoardColumn, type BoardLane } from './CardBoard'
import { ColumnManagerDialog } from './ColumnManagerDialog'
import { KanbanFilterBar } from './KanbanFilterBar'
import { emptyFilter, matches } from './kanbanFilter'
import s from './kanban.module.css'

type GroupBy = 'status' | 'assignee' | 'family'

export function KanbanPage() {
  const pid = useUiStore((st) => st.currentProjectId)
  const project = (useProjects().data ?? []).find((p) => p.id === pid)
  const nodes = useNodes(pid).data ?? []
  const sprints = useSprints(pid).data ?? []
  const users = useUsers().data ?? []
  const actions = useNodeActions()
  // 보던 상태는 다른 메뉴에 갔다 와도 유지
  const [mode, setMode] = useViewState<'root' | 'all'>('kanban:mode', 'root')
  const [groupBy, setGroupBy] = useViewState<GroupBy>('kanban:groupBy', 'status')
  const [filter, setFilter] = useViewState('kanban:filter', emptyFilter())
  const [lines, setLines] = useViewState('kanban:lines', true)
  const [columns, setColumns] = useState(false)
  if (!project) return <div className={s.page}><div className={s.sticky}><h1>캔버스</h1></div><EmptyState text="스페이스를 불러오는 중…" /></div>

  const roots = rootsOf(nodes, project.id)
  // 카드 순서 = 트리 순서 (루트 노드 → 그 하위들)
  const order = new Map(roots.flatMap((r) => [r, ...descendantsOf(nodes, r.id)]).map((n, i) => [n.id, i]))
  const visible = (mode === 'root' ? roots : nodes)
    .filter((n) => matches(n, filter, { nodes, sprints, done: isDone(project, n) }))
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
  const members = users.filter((u) => project.members.includes(u.id))
  const cols = (list: typeof visible): BoardColumn[] => project.statuses.map((st) => ({
    key: st.id, title: st.name, color: statusColor(project, st.id), done: st.done, nodes: list.filter((n) => n.statusId === st.id),
  }))
  const lanes: BoardLane[] = groupBy === 'status' ? [{ key: '', title: '', columns: cols(visible) }]
    : groupBy === 'assignee' ? members.map((u) => ({ key: u.id, title: u.name, columns: cols(visible.filter((n) => n.assigneeId === u.id)) }))
    : roots.map((r) => ({ key: r.id, title: `${r.id} ${r.title}`, columns: cols(visible.filter((n) => rootOf(nodes, n.id)?.id === r.id)) }))

  const onDrop = (id: string, statusId: string, lane: string) => {
    const n = nodes.find((x) => x.id === id)
    if (!n) return
    if (n.statusId !== statusId) void actions.setStatus(id, statusId)
    if (groupBy === 'assignee' && lane && lane !== n.assigneeId) void actions.update(id, { assigneeId: lane })
  }

  return (
    <div className={s.page}>
      <div className={s.sticky}>
        <div className={s.titleBar}>
          <h1>캔버스</h1><span className={s.sub}><ProjectKey project={project} /></span>
          <span style={{ flex: 1 }} />
          <SegmentedControl label="보기" value={mode} onChange={setMode} items={[['root', '루트 노드만'], ['all', '전체 노드']]} />
          <SegmentedControl label="묶어 보기" value={groupBy} onChange={setGroupBy} items={[['status', '상태'], ['assignee', '담당자별'], ['family', '루트 노드별']]} />
          <Button size="sm" icon={Columns3} onClick={() => setColumns(true)}>스테이지 관리</Button>
          <Button size="sm" variant="primary" icon={Plus} onClick={() => actions.addRoot(undefined, project.id)}>새 노드</Button>
        </div>
        <KanbanFilterBar filter={filter} onChange={setFilter} members={members} sprints={sprints} roots={roots}
          lines={mode === 'all' ? { on: lines, toggle: () => setLines(!lines) } : undefined} />
      </div>
      <CardBoard project={project} nodes={nodes} roots={roots} mode={mode} lanes={lanes} lines={lines} onDrop={onDrop} scrollKey="kanban" />
      {columns && <ColumnManagerDialog project={project} onClose={() => setColumns(false)} />}
    </div>
  )
}
