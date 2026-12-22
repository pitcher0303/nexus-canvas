// GanttView (docs/react-spec/08-schedule.md): 왼쪽 트리(끌어서 순서·상위 변경) + 오른쪽 타임라인(스프린트 띠·날짜·막대)
import { format, parseISO } from 'date-fns'
import { CalendarPlus, ChevronRight, Plus } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent as RPointerEvent } from 'react'
import { Button } from '@/design/Button'
import { SegmentedControl } from '@/design/choice'
import { Avatar } from '@/design/display'
import { cx } from '@/design/cx'
import { DateInput, Select } from '@/design/inputs'
import { useMe, useUsers } from '@/domain/api'
import { childrenOf, descendantsOf, isDone, progressOf, rootOf, rootsOf, sprintOf } from '@/domain/nodeRules'
import type { Node, Project, Sprint } from '@/domain/types'
import { elementAt, usePointerDrag } from '@/hooks/usePointerDrag'
import { familyColor } from '@/features/kanban/kanbanFilter'
import { NodeTarget } from '@/features/node/NodeTarget'
import { useNodeActions } from '@/features/node/useNodeActions'
import { openMenu, useContextMenuStore } from '@/shared/contextMenu'
import { useUiStore } from '@/stores/ui'
import { dayList, dayWidthFor, offsetOf, RANGES, rangeOf, shiftDay, type RangeKey } from './ganttRange'
import { useBarDrag } from './useBarDrag'
import { sprintMenuItems } from './useSprintActions'
import s from './schedule.module.css'

const LEFT = 320
type Mine = 'none' | 'hl' | 'only'

export function GanttView({ project, nodes, sprints }: { project: Project; nodes: Node[]; sprints: Sprint[] }) {
  const actions = useNodeActions()
  const me = useMe().data
  const users = useUsers().data ?? []
  const expanded = useUiStore((st) => st.expanded)
  const setExpanded = useUiStore((st) => st.setExpanded)
  const [range, setRange] = useState<RangeKey>('6w')
  const [custom, setCustom] = useState<[string, string]>(['', ''])
  const [mine, setMine] = useState<Mine>('none')
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1100)
  useLayoutEffect(() => {
    const el = wrap.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setWidth(e!.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const today = format(new Date(), 'yyyy-MM-dd')
  const [from, to] = rangeOf(range, new Date(), nodes, custom[0] && custom[1] ? custom : undefined)
  const days = dayList(from, to)
  const dw = dayWidthFor(width - LEFT - 2, days.length)
  const roots = rootsOf(nodes, project.id)
  const rows: { node: Node; depth: number }[] = []
  const walk = (n: Node, depth: number) => { rows.push({ node: n, depth }); if (expanded[n.id]) for (const k of childrenOf(nodes, n.id)) walk(k, depth + 1) }
  roots.forEach((r) => walk(r, 0))
  const x = (d: string) => offsetOf(from, d) * dw

  const bars = useBarDrag(dw, (n, mode, d) => {
    if (mode === 'end') void actions.setPeriod(n.id, n.start, n.due && shiftDay(n.due, d))
    else void actions.setPeriod(n.id, n.start && shiftDay(n.start, d), n.due && shiftDay(n.due, d), true)
  }, (id) => descendantsOf(nodes, id).map((k) => k.id))

  // 왼쪽 행 끌기: 놓은 행 위/아래로. 다른 상위의 행이면 그 상위 아래로 (자기 하위 안은 금지)
  const rowDrag = usePointerDrag<string, { id: string; after: boolean }>({
    scroller: () => wrap.current,
    findTarget: (px, py, moved) => {
      const el = elementAt(px, py, '[data-grow]')
      if (!el || el.dataset.grow === moved) return null
      const bad = descendantsOf(nodes, moved).some((d) => d.id === el.dataset.grow)
      el.toggleAttribute('data-invalid', bad)
      const r = el.getBoundingClientRect()
      return { el, data: { id: el.dataset.grow!, after: py > r.top + r.height / 2 } }
    },
    onDrop: (moved, t) => { if (t) void actions.move(moved, t.data.id, t.data.after) },
  })

  /** 빈 곳 우클릭: 누른 날짜로 시작하는 새 대표 노드 */
  const emptyMenu = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const date = shiftDay(from, Math.floor((e.clientX - r.left) / dw))
    e.preventDefault()
    useContextMenuStore.getState().show({ x: e.clientX, y: e.clientY, title: format(parseISO(date), 'M월 d일'),
      items: [{ icon: CalendarPlus, label: `새 대표 노드 (${format(parseISO(date), 'M/d')} 시작)`, run: () => actions.addRoot(date, project.id) }] })
  }
  const allOpen = roots.every((r) => expanded[r.id])
  const toggleAll = () => nodes.filter((n) => childrenOf(nodes, n.id).length).forEach((n) => setExpanded(n.id, !allOpen))
  const thin = dw < 22
  const tl = days.length * dw
  const curSprint = sprints.find((sp) => today >= sp.start && today <= sp.end)

  return (
    <div className={s.gantt}>
      <div className={s.toolbar}>
        <SegmentedControl label="보기 범위" value={range} onChange={setRange} items={RANGES} />
        {range === 'custom' && <>
          <DateInput aria-label="범위 시작" value={custom[0]} onChange={(e) => setCustom([e.target.value, custom[1]])} />~
          <DateInput aria-label="범위 끝" value={custom[1]} min={custom[0]} onChange={(e) => setCustom([custom[0], e.target.value])} />
        </>}
        <Select aria-label="내 담당" value={mine} onChange={(e) => setMine(e.target.value as Mine)}>
          <option value="none">내 담당: 표시 안 함</option><option value="hl">내 담당: 강조</option><option value="only">내 것만 진하게</option>
        </Select>
        <span style={{ flex: 1 }} />
        <Button size="sm" onClick={toggleAll}>{allOpen ? '모두 접기' : '모두 펼치기'}</Button>
        <Button size="sm" variant="primary" icon={Plus} onClick={() => actions.addRoot(undefined, project.id)}>새 대표 노드</Button>
      </div>
      <div ref={wrap} className={s.grid} style={{ '--dw': `${dw}px`, '--left': `${LEFT}px` } as CSSProperties}>
        <div className={s.headRow}>
          <div className={s.leftHead}>노드 <small>{nodes.length}개</small></div>
          <div className={s.timeHead} style={{ width: tl }}>
            <div className={s.band}>
              {sprints.filter((sp) => sp.end >= from && sp.start <= to).map((sp) => {
                const l = Math.max(0, x(sp.start)), r = Math.min(tl, x(sp.end) + dw)
                return <div key={sp.id} className={cx(s.sprint, sp.id === curSprint?.id && s.sprintNow)} style={{ left: l, width: r - l }}
                  onContextMenu={(e) => openMenu(e, sprintMenuItems(sp), sp.name)} data-hint={`${sp.name}|우클릭: 이름·기간 편집 · 삭제`}>{sp.name}</div>
              })}
            </div>
            <div className={s.days}>
              {days.map((d) => {
                const dt = parseISO(d), wd = dt.getDay(), first = dt.getDate() === 1
                const show = !thin || wd === 1 || first
                return <div key={d} className={cx(s.day, (wd === 0 || wd === 6) && s.weekend, d === today && s.today)} title={d}>
                  {(first || d === from) && <span className={s.month}>{format(dt, 'M월')}</span>}{show ? dt.getDate() : ''}
                </div>
              })}
            </div>
          </div>
        </div>
        <div className={s.body} style={{ width: LEFT + tl }}>
          {today >= from && today <= to && <div className={s.todayLine} style={{ left: LEFT + x(today) + dw / 2 }} />}
          {rows.map(({ node, depth }) => {
            const kids = childrenOf(nodes, node.id)
            const root = rootOf(nodes, node.id)
            const mineRow = node.assigneeId === me?.id
            const [bs, be] = bars.preview(node)
            const user = users.find((u) => u.id === node.assigneeId)
            return (
              <div key={node.id} className={cx(s.row, mine !== 'none' && mineRow && s.mine, mine === 'only' && !mineRow && s.faded)}>
                <NodeTarget nodeId={node.id} context="ganttRow" className={s.left} style={{ paddingLeft: 8 + depth * 16, '--fam': familyColor(roots, root?.id) } as CSSProperties}
                  extra={{ 'data-grow': node.id, onPointerDown: (e: RPointerEvent<HTMLElement>) => rowDrag(e, node.id) }}>
                  {kids.length
                    ? <button type="button" className={s.tog} aria-expanded={!!expanded[node.id]} aria-label={expanded[node.id] ? '접기' : '펼치기'}
                        onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setExpanded(node.id, !expanded[node.id]) }}><ChevronRight size={14} /></button>
                    : <span className={s.togSpace} />}
                  <b>{node.id}</b><span className={cx(s.title, isDone(project, node) && s.doneText)}>{node.title}</span>
                  {kids.length > 0 && <small className={s.kids}>{kids.length}</small>}
                  {user && <Avatar user={user} size={20} />}
                </NodeTarget>
                <div className={s.track} style={{ width: tl }} onContextMenu={(e) => { if (e.target === e.currentTarget) emptyMenu(e) }}>
                  {bs && be ? <Bar node={node} project={project} nodes={nodes} sprints={sprints} start={bs} due={be} left={x(bs)} width={(offsetOf(bs, be) + 1) * dw}
                    isParent={kids.length > 0} mine={mine !== 'none' && mineRow} onDrag={bars.start} />
                    : <button type="button" className={s.noDate} style={{ left: Math.max(0, x(today)) }} onClick={() => actions.editPeriod(node.id)}>일정 없음 · 눌러서 기간 지정</button>}
                </div>
              </div>
            )
          })}
          <button type="button" className={s.addRoot} onClick={() => actions.addRoot(undefined, project.id)}><Plus size={14} />새 대표 노드</button>
        </div>
      </div>
    </div>
  )
}

interface BarProps {
  node: Node; project: Project; nodes: Node[]; sprints: Sprint[]
  start: string; due: string; left: number; width: number; isParent: boolean; mine: boolean
  onDrag: (e: RPointerEvent<HTMLElement>, node: Node, mode: 'move' | 'end') => void
}

/** 막대: 끌기 = 일정 이동(하위 함께), 오른쪽 끝 = 마감, 더블클릭 = 기간 편집, 클릭 = 미리보기. 상위는 꺾쇠 요약 막대 + 진행률 */
function Bar({ node, project, nodes, sprints, start, due, left, width, isParent, mine, onDrag }: BarProps) {
  const actions = useNodeActions()
  const done = isDone(project, node)
  const progress = progressOf(nodes, project, node.id)
  const sp = sprintOf(sprints, { projectId: node.projectId, start })
  return (
    <NodeTarget nodeId={node.id} context="ganttBar" className={cx(s.bar, isParent && s.parentBar, done && s.barDone, mine && s.barMine)}
      style={{ left, width: Math.max(width, 6), '--p': `${Math.round((progress ?? 0) * 100)}%` } as CSSProperties}
      extra={{ onPointerDown: (e: RPointerEvent<HTMLElement>) => onDrag(e, node, 'move'), onDoubleClick: () => actions.editPeriod(node.id), 'aria-label': `${node.id} ${start}~${due}${sp ? ` · ${sp.name}` : ''}` }}>
      {!isParent && <span className={s.barText}>{node.title}</span>}
      {mine && <span className={s.meTag}>나</span>}
      <span className={s.handle} onPointerDown={(e) => onDrag(e, node, 'end')} aria-hidden="true" />
      {isParent && <span className={s.barLabel}>{node.title}{progress !== null && ` · ${Math.round(progress * 100)}%`}</span>}
    </NodeTarget>
  )
}
