// SprintBoardView: 백로그 + 스프린트별 컬럼. 칸반 보드(CardBoard)를 그대로 쓰고 컬럼만 스프린트로
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { Ellipsis } from 'lucide-react'
import { useViewState } from '@/stores/viewState'
import { IconButton } from '@/design/Button'
import { ProgressBar, Tag } from '@/design/display'
import { isDone, rootsOf, sprintOf } from '@/domain/nodeRules'
import type { Node, Project, Sprint } from '@/domain/types'
import { CardBoard, type BoardColumn } from '@/features/kanban/CardBoard'
import { FamilyFocusChip } from '@/features/kanban/FamilyFocusChip'
import { FilterChip } from '@/design/choice'
import { useNodeActions } from '@/features/node/useNodeActions'
import { openMenu } from '@/shared/contextMenu'
import { shiftDay } from './ganttRange'
import { sprintMenuItems } from './useSprintActions'
import s from './schedule.module.css'

const md = (d: string) => format(parseISO(d), 'M/d')

export function SprintBoardView({ project, nodes, sprints, mode }: { project: Project; nodes: Node[]; sprints: Sprint[]; mode: 'root' | 'all' }) {
  const actions = useNodeActions()
  const [lines, setLines] = useViewState('sprint:lines', true)
  const today = format(new Date(), 'yyyy-MM-dd')
  const roots = rootsOf(nodes, project.id)
  const shown = mode === 'root' ? roots : nodes
  const sorted = [...sprints].sort((a, b) => a.start.localeCompare(b.start))
  const inSprint = (sp: Sprint | null) => shown.filter((n) => (sprintOf(sprints, n)?.id ?? null) === (sp?.id ?? null))
  const columns: BoardColumn[] = [
    { key: 'backlog', title: '백로그', color: 'var(--muted)', nodes: inSprint(null) },
    ...sorted.map((sp): BoardColumn => {
      const list = inSprint(sp)
      const now = today >= sp.start && today <= sp.end
      return {
        key: sp.id, title: sp.name, color: now ? 'var(--pri)' : '#b4b8cc', nodes: list,
        head: <span className={s.sprintHead}>
          {now && <Tag tone="pri">진행 중</Tag>}<small>{md(sp.start)}~{md(sp.end)}</small>
          <span className={s.grow} />
          <ProgressBar value={list.length ? list.filter((n) => isDone(project, n)).length / list.length : null} width={56} />
          <IconButton icon={Ellipsis} size="sm" label="스프린트 메뉴" onClick={(e) => openMenu(e, sprintMenuItems(sp), sp.name)} />
        </span>,
      }
    }),
  ]
  /** 놓기: 스프린트면 길이를 유지한 채 시작일을 스프린트 시작으로(하위 함께), 일정이 없던 노드는 5일짜리, 백로그면 일정 비움 */
  const onDrop = (id: string, col: string) => {
    const n = nodes.find((x) => x.id === id)
    if (!n) return
    if (col === 'backlog') { if (n.start || n.due) void actions.setPeriod(id, null, null); return }
    const sp = sprints.find((x) => x.id === col)
    if (!sp || sprintOf(sprints, n)?.id === sp.id) return
    if (!n.start) { void actions.setPeriod(id, sp.start, shiftDay(sp.start, 4)); return }
    const len = n.due ? differenceInCalendarDays(parseISO(n.due), parseISO(n.start)) : 4
    void actions.setPeriod(id, sp.start, shiftDay(sp.start, len), true)
  }
  return (
    <>
      <div className={s.sprintBar}>
        <FamilyFocusChip />
        <span style={{ flex: 1 }} />
        {mode === 'all' && <FilterChip active={lines} onToggle={() => setLines(!lines)}>연결선</FilterChip>}
      </div>
      <CardBoard project={project} nodes={nodes} roots={roots} mode={mode} lanes={[{ key: '', title: '', columns }]} lines={lines} onDrop={onDrop} scrollKey="sprint" />
    </>
  )
}
