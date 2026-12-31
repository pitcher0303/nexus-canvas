// GanttView (docs/nexus-canvas-web/old/react-spec/08-schedule.md): 왼쪽 트리(끌어서 순서·상위 변경) + 오른쪽 타임라인(스프린트 띠·날짜·막대)
import { format, parseISO } from 'date-fns'
import { ArrowUpDown, CalendarPlus, Check, ChevronLeft, ChevronRight, CornerDownRight, CornerUpLeft, Info, Plus } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as RKeyboardEvent, type MouseEvent, type PointerEvent as RPointerEvent } from 'react'
import { Button, IconButton } from '@/design/Button'
import { SegmentedControl } from '@/design/choice'
import { Avatar } from '@/design/display'
import { cx } from '@/design/cx'
import { DateInput, Select } from '@/design/inputs'
import { useMe, useUsers } from '@/domain/api'
import { childrenOf, descendantsOf, isDone, progressOf, rootOf, rootsOf, sprintOf } from '@/domain/nodeRules'
import type { Node, Space, Sprint } from '@/domain/types'
import { hasNoAssignee, userById } from '@/domain/users'
import { usePointerDrag } from '@/hooks/usePointerDrag'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { familyColor } from '@/features/kanban/kanbanFilter'
import { NodeTarget } from '@/features/node/NodeTarget'
import { PresenceLabel } from '@/features/node/PresenceLabel'
import { usePresenceOf } from '@/features/node/usePresenceOf'
import { presenceDragEnd, presenceDragStart } from '@/shared/presenceSignal'
import { ThreadMark } from '@/features/node/ThreadMark'
import { statusColor } from '@/features/node/useNodeInfo'
import { useNodeActions } from '@/features/node/useNodeActions'
import { openMenu, useContextMenuStore } from '@/shared/contextMenu'
import { useUiStore } from '@/stores/ui'
import { useViewState } from '@/stores/viewState'
import { canShift, dayList, dayWidthFor, offsetOf, RANGES, rangeOf, shiftDay, shiftToShow, type RangeKey } from './ganttRange'
import { dropAction, dropLabel, levelDelta, planRowDrop, type RowDrop } from './rowDrop'
import { useBarDrag, type BarMode } from './useBarDrag'
import { sprintMenuItems } from './useSprintActions'
import s from './schedule.module.css'

/** 왼쪽 열(노드 이름) 너비: 기본 · 최소 · 최대 */
const LEFT = 320, LEFT_MIN = 200, LEFT_MAX = 640
/** 행 높이 (.row height와 같게) */
const ROW = 36
type Mine = 'none' | 'hl' | 'only'

export function GanttView({ space, nodes, sprints }: { space: Space; nodes: Node[]; sprints: Sprint[] }) {
  const actions = useNodeActions()
  const me = useMe().data
  const users = useUsers().data ?? []
  const expanded = useUiStore((st) => st.expanded)
  const setExpanded = useUiStore((st) => st.setExpanded)
  const [range, setRange] = useViewState<RangeKey>('gantt:range', '6w')
  const [custom, setCustom] = useViewState<[string, string]>('gantt:custom', ['', ''])
  const [mine, setMine] = useViewState<Mine>('gantt:mine', 'none')
  // 왼쪽 열 너비: 머리 오른쪽 끝을 끌어 바꾸고(끄는 동안은 화면에만), 놓으면 보던 상태로 남긴다. 더블클릭 = 기본값
  const [leftSaved, setLeftSaved] = useViewState('gantt:left', LEFT)
  const [leftLive, setLeftLive] = useState<number | null>(null)
  const leftW = leftLive ?? leftSaved
  const resizeLeft = (e: RPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    const sx = e.clientX, start = leftW
    const clamp = (x: number) => Math.max(LEFT_MIN, Math.min(LEFT_MAX, start + x - sx))
    const move = (ev: PointerEvent) => setLeftLive(clamp(ev.clientX))
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      setLeftSaved(clamp(ev.clientX)); setLeftLive(null)
      delete document.body.dataset.resizing
    }
    document.body.dataset.resizing = 'col'
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const wrap = useRef<HTMLDivElement>(null)
  useScrollMemory('gantt', wrap)
  const [width, setWidth] = useState(1100)
  useLayoutEffect(() => {
    const el = wrap.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setWidth(e!.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const today = format(new Date(), 'yyyy-MM-dd')
  // 보기 범위 위치: 오늘 기준에서 옮긴 날 수 (2주·6주·3개월만). 다른 메뉴에 갔다 와도 유지
  const [shift, setShift] = useViewState('gantt:shift', 0)
  // ‹ › 는 범위를 넘기지 않고 그쪽으로 기간을 덧붙인다 [앞에 더한 날, 뒤에 더한 날]
  const [ext, setExt] = useViewState<[number, number]>('gantt:ext', [0, 0])
  const [baseFrom, baseTo] = rangeOf(range, new Date(), nodes, custom[0] && custom[1] ? custom : undefined, shift)
  const movable = canShift(range)
  const from = movable ? shiftDay(baseFrom, -ext[0]) : baseFrom, to = movable ? shiftDay(baseTo, ext[1]) : baseTo
  const days = dayList(from, to)
  const unit = range === '3m' ? 14 : 7
  const extend = (dir: -1 | 1, n = unit) => { if (movable) setExt(([a, b]) => (dir < 0 ? [a + n, b] : [a, b + n])) }
  const reset = () => { setShift(0); setExt([0, 0]) }
  // 막대가 잘린 쪽으로 옮겨 그 노드를 보여 주고 잠깐 강조
  const [flash, setFlash] = useState<string | null>(null)
  const showNode = (n: Node, side: 'start' | 'end') => {
    if (!n.start || !n.due) return
    const len = dayList(baseFrom, baseTo).length
    if (movable) setExt([0, 0])
    if (movable) setShift(side === 'start' ? shiftToShow(range, new Date(), nodes, n.start, 2) : shiftToShow(range, new Date(), nodes, n.due, len - 3))
    else setCustom(side === 'start' ? [shiftDay(n.start, -2), shiftDay(n.start, len - 3)] : [shiftDay(n.due, 3 - len), shiftDay(n.due, 2)])
    if (!movable) setRange('custom')
    setFlash(n.id)
    window.setTimeout(() => setFlash((f) => (f === n.id ? null : f)), 1600)
  }
  // ← → 키: 그쪽으로 기간 덧붙이기 (입력 중·창이 열려 있을 때는 무시)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (document.querySelector('[role=dialog], [role=menu]')) return
      e.preventDefault()
      extend(e.key === 'ArrowLeft' ? -1 : 1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  const dw = dayWidthFor(width - leftW - 2, days.length)
  const roots = rootsOf(nodes, space.id)
  const rows: { node: Node; depth: number }[] = []
  const walk = (n: Node, depth: number) => { rows.push({ node: n, depth }); if (expanded[n.id]) for (const k of childrenOf(nodes, n.id)) walk(k, depth + 1) }
  roots.forEach((r) => walk(r, 0))
  const x = (d: string) => offsetOf(from, d) * dw

  const bars = useBarDrag(dw, (n, mode, d) => {
    if (mode === 'end') void actions.setPeriod(n.id, n.start, n.due && shiftDay(n.due, d))
    else if (mode === 'start') void actions.setPeriod(n.id, n.start && shiftDay(n.start, d), n.due)
    else void actions.setPeriod(n.id, n.start && shiftDay(n.start, d), n.due && shiftDay(n.due, d), true)
  }, (id) => descendantsOf(nodes, id).map((k) => k.id))

  // 왼쪽 행 끌기 (rowDrop.ts): 세로 = 어느 행 사이에 넣을지, 가로로 끈 거리 = 레벨(오른쪽 = 하위, 왼쪽 = 밖으로).
  // 끄는 동안 넣을 자리에 들여쓴 선과 "NX-101의 하위 · NX-103 다음"을, 새 상위 행은 배경으로 보인다
  const body = useRef<HTMLDivElement>(null)
  const dragX = useRef(0)
  const dragLevel = useRef(0)
  const [drop, setDrop] = useState<(RowDrop & { moved: string }) | null>(null)
  const rowDrag = usePointerDrag<string, RowDrop>({
    scroller: () => wrap.current,
    findTarget: (px, py, moved) => {
      const el = body.current
      const src = rows.find((r) => r.node.id === moved)
      if (!el || !src) return null
      const gap = Math.round((py - el.getBoundingClientRect().top) / ROW)
      dragLevel.current = levelDelta(px - dragX.current, dragLevel.current)
      const plan = planRowDrop(rows, nodes, moved, gap, src.depth + dragLevel.current)
      setDrop((d) => (plan && d && d.at === plan.at && d.depth === plan.depth ? d : plan && { ...plan, moved }))
      return plan && { el, data: plan }
    },
    onDrop: (moved, t) => {
      setDrop(null)
      if (!t) return
      const sibs = (t.data.parentId ? childrenOf(nodes, t.data.parentId) : roots).filter((n) => n.id !== moved)
      const act = dropAction(t.data, sibs[0]?.id ?? null)
      if (act?.kind === 'inside') void actions.moveUnder(moved, act.targetId)
      else if (act) void actions.move(moved, act.targetId, act.kind === 'after')
    },
    onStart: (id) => presenceDragStart(space.id, id),
    onEnd: (id) => { setDrop(null); presenceDragEnd(id) },
  })
  const dragIds = drop ? new Set([drop.moved, ...descendantsOf(nodes, drop.moved).map((n) => n.id)]) : null
  const keyOf = (id: string) => nodes.find((n) => n.id === id)?.key ?? ''

  // 키보드: Tab = 바로 앞 형제의 하위로, Shift+Tab = 상위 밖으로(상위 다음), Alt+↑↓ = 같은 레벨에서 순서 바꾸기
  const rowKey = (e: RKeyboardEvent<HTMLElement>, node: Node) => {
    if (e.target !== e.currentTarget) return
    const sibs = node.parentId ? childrenOf(nodes, node.parentId) : roots
    const i = sibs.findIndex((n) => n.id === node.id)
    const prev = sibs[i - 1], next = sibs[i + 1]
    const run = (f: () => void) => { e.preventDefault(); f() }
    if (e.key === 'Tab' && !e.shiftKey && prev) run(() => { setExpanded(prev.id, true); void actions.moveUnder(node.id, prev.id) })
    else if (e.key === 'Tab' && e.shiftKey && node.parentId) run(() => void actions.move(node.id, node.parentId!, true))
    else if (e.altKey && e.key === 'ArrowUp' && prev) run(() => void actions.move(node.id, prev.id, false))
    else if (e.altKey && e.key === 'ArrowDown' && next) run(() => void actions.move(node.id, next.id, true))
  }

  /** 빈 곳 우클릭: 누른 날짜로 시작하는 새 루트 노드 */
  const emptyMenu = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const date = shiftDay(from, Math.floor((e.clientX - r.left) / dw))
    e.preventDefault()
    useContextMenuStore.getState().show({ x: e.clientX, y: e.clientY, title: format(parseISO(date), 'M월 d일'),
      items: [{ icon: CalendarPlus, label: `새 루트 노드 (${format(parseISO(date), 'M/d')} 시작)`, run: () => actions.addRoot(date, space.id) }] })
  }
  // 하위가 있는 노드만 펼침·접힘이 있다. 하위 없는 루트까지 세면 "모두 펼침"이 되지 않아 [모두 접기]가 나오지 않았다
  const parents = nodes.filter((n) => childrenOf(nodes, n.id).length > 0)
  const allOpen = parents.length > 0 && parents.every((n) => expanded[n.id])
  const toggleAll = () => parents.forEach((n) => setExpanded(n.id, !allOpen))
  const thin = dw < 22
  const tl = days.length * dw
  const curSprint = sprints.find((sp) => today >= sp.start && today <= sp.end)
  // 펼친 루트 노드의 가족 묶음 상자 (목업 g-group): 대표 행 ~ 마지막 하위 행, 가족 전체 기간
  const groups = rows.flatMap(({ node, depth }, i) => {
    if (depth !== 0 || !expanded[node.id]) return []
    let j = i
    while (j + 1 < rows.length && rows[j + 1]!.depth > 0) j++
    const fam = [node, ...descendantsOf(nodes, node.id)].filter((n) => n.start && n.due)
    if (j === i || !fam.length) return []
    const s0 = fam.reduce((a, n) => (n.start! < a ? n.start! : a), fam[0]!.start!)
    const e0 = fam.reduce((a, n) => (n.due! > a ? n.due! : a), fam[0]!.due!)
    const l = Math.max(0, x(s0)), r = Math.min(tl, x(e0) + dw)
    if (r <= 0 || l >= tl) return []
    return [{ id: node.id, top: i * ROW + 2, height: (j - i + 1) * ROW - 4, left: l - 4, width: r - l + 8, color: familyColor(roots, node.id),
      label: `${node.key} 하위 ${descendantsOf(nodes, node.id).length}개 · ${format(parseISO(s0), 'M/d')}~${format(parseISO(e0), 'M/d')}` }]
  })

  return (
    <div className={s.gantt}>
      <div className={s.toolbar}>
        <SegmentedControl label="보기 범위" value={range} onChange={(v) => { setRange(v); reset() }} items={RANGES} />
        {movable && (
          <span className={s.nav}>
            <IconButton icon={ChevronLeft} label={`앞으로 ${unit}일 더 보기|←`} bordered onClick={() => extend(-1)} />
            <Button size="sm" disabled={shift === 0 && !ext[0] && !ext[1]} onClick={reset}>오늘</Button>
            <IconButton icon={ChevronRight} label={`뒤로 ${unit}일 더 보기|→`} bordered onClick={() => extend(1)} />
            <small className={s.sub}>{format(parseISO(from), 'M/d')} ~ {format(parseISO(to), 'M/d')}</small>
          </span>
        )}
        {range === 'custom' && <>
          <DateInput aria-label="범위 시작" value={custom[0]} onChange={(e) => setCustom([e.target.value, custom[1]])} />~
          <DateInput aria-label="범위 끝" value={custom[1]} min={custom[0]} onChange={(e) => setCustom([custom[0], e.target.value])} />
        </>}
        <Select aria-label="내 담당" value={mine} onChange={(e) => setMine(e.target.value as Mine)}>
          <option value="none">내 담당: 표시 안 함</option><option value="hl">내 담당: 강조</option><option value="only">내 것만 진하게</option>
        </Select>
        <small className={s.sub}>{days.length}일</small>
        <span style={{ flex: 1 }} />
        <Button size="sm" onClick={toggleAll}>{allOpen ? '모두 접기' : '모두 펼치기'}</Button>
        <Button size="sm" variant="primary" icon={Plus} onClick={() => actions.addRoot(undefined, space.id)}>새 루트 노드</Button>
      </div>
      <div ref={wrap} className={s.grid} style={{ '--dw': `${dw}px`, '--left': `${leftW}px` } as CSSProperties}>
        <div className={s.headRow}>
          <div className={s.leftHead}>노드 <small>{nodes.length}개</small>
            <span className={s.colResize} role="separator" aria-orientation="vertical" aria-label="노드 열 너비" data-hint="열 너비|끌어서 바꾸기 · 더블클릭 = 기본 너비"
              onPointerDown={resizeLeft} onDoubleClick={() => setLeftSaved(LEFT)} />
          </div>
          <div className={s.timeHead} style={{ width: tl }}>
            <div className={s.band}>
              {sprints.filter((sp) => sp.end >= from && sp.start <= to).map((sp) => {
                const l = Math.max(0, x(sp.start)), r = Math.min(tl, x(sp.end) + dw)
                return <div key={sp.id} className={cx(s.sprint, sp.id === curSprint?.id && s.sprintNow)} style={{ left: l, width: r - l }}
                  onContextMenu={(e) => openMenu(e, sprintMenuItems(sp), sp.name)} data-hint={`${sp.name}|우클릭: 이름·기간 편집 · 삭제`}>{sp.name}</div>
              })}
            </div>
            {/* 월 표시는 스프린트 띠와 겹치지 않게 따로 한 줄 */}
            <div className={s.months}>
              {days.filter((d, i) => i === 0 || d.endsWith('-01')).map((d, k) => <span key={d} style={{ left: x(d) }}>{format(parseISO(d), k === 0 || d.endsWith('01-01') ? 'yyyy년 M월' : 'M월')}</span>)}
              {today >= from && today <= to && <i className={s.todayFlag} style={{ left: x(today) + dw / 2 }}>오늘 {format(parseISO(today), 'M/d')}</i>}
            </div>
            <div className={s.days}>
              {days.map((d) => {
                const dt = parseISO(d), wd = dt.getDay(), first = dt.getDate() === 1
                const show = !thin || wd === 1 || first
                return <div key={d} className={cx(s.day, (wd === 0 || wd === 6) && s.weekend, d === today && s.today, d === today && thin && s.todayThin)} title={d}>
                  {show && d !== today ? dt.getDate() : d === today && !thin ? dt.getDate() : ''}
                </div>
              })}
            </div>
          </div>
        </div>
        <div ref={body} className={s.body} style={{ width: leftW + tl }}>
          {today >= from && today <= to && <div className={s.todayLine} style={{ left: leftW + x(today) + dw / 2 }} />}
          {groups.map((g) => (
            <div key={g.id} className={s.group} style={{ top: g.top, height: g.height, left: leftW + g.left, width: g.width, '--fam': g.color } as CSSProperties} aria-hidden="true">
              <span>{g.label}</span>
            </div>
          ))}
          {rows.map(({ node, depth }, i) => {
            // 끌어 놓을 자리 선: 바로 위 행의 아래쪽에 (맨 위면 첫 행의 위쪽에) 붙인다
            const lineHere = drop && (drop.at > 0 ? i === drop.at - 1 : i === 0)
            // 상위가 바뀌는 끌기면 새 상위 행을 같은 색으로 칠하고 "새 상위" 표시 (순서만 바꿀 때는 칠하지 않는다)
            const newParent = !!drop && !drop.noop && drop.kind !== 'order' && drop.parentId === node.id
            const kids = childrenOf(nodes, node.id)
            const root = rootOf(nodes, node.id)
            const mineRow = node.assigneeId === me?.id
            const [bs, be] = bars.preview(node)
            const user = userById(users, node.assigneeId)
            return (
              <div key={node.id} className={cx(s.row, mine !== 'none' && mineRow && s.mine, mine === 'only' && !mineRow && s.faded, dragIds?.has(node.id) && s.dragRow)}>
                <NodeTarget nodeId={node.id} context="ganttRow" className={cx(s.left, newParent && s.dropParent, newParent && drop && s[`drop_${drop.kind}`], lineHere && s.dropHost)}
                  style={{ paddingLeft: 8 + depth * 16, '--fam': familyColor(roots, root?.id) } as CSSProperties}
                  extra={{ 'data-grow': node.id, onPointerDown: (e: RPointerEvent<HTMLElement>) => { dragX.current = e.clientX; dragLevel.current = 0; rowDrag(e, node.id) }, onKeyDown: (e: RKeyboardEvent<HTMLElement>) => rowKey(e, node) }}>
                  {lineHere && drop && (
                    <span className={cx(s.dropLine, s[`drop_${drop.noop ? 'noop' : drop.kind}`], drop.at === 0 && s.dropLineTop)} style={{ left: 8 + drop.depth * 16 + 20 }} aria-hidden="true">
                      <b>
                        {drop.kind === 'order' ? <ArrowUpDown size={12} strokeWidth={2.5} /> : drop.kind === 'in' ? <CornerDownRight size={12} strokeWidth={2.5} /> : <CornerUpLeft size={12} strokeWidth={2.5} />}
                        {dropLabel(drop, keyOf)}
                      </b>
                    </span>
                  )}
                  {kids.length
                    ? <button type="button" className={s.tog} aria-expanded={!!expanded[node.id]} aria-label={expanded[node.id] ? '접기' : '펼치기'}
                        onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setExpanded(node.id, !expanded[node.id]) }}><ChevronRight size={14} /></button>
                    : <span className={s.togSpace} />}
                  <i className={s.stDot} style={{ background: statusColor(space, node.stageId) }} />
                  <b>{node.key}</b><span className={cx(s.title, isDone(space, node) && s.doneText)}>{node.title}</span>
                  {newParent && <span className={s.newParentTag}>새 상위</span>}
                  {mine !== 'none' && mineRow && <span className={s.meTag}>나</span>}
                  <ThreadMark nodeId={node.id} />
                  <PresenceLabel nodeId={node.id} compact />
                  {kids.length > 0 && <small className={s.kids}>{kids.length}</small>}
                  {hasNoAssignee(users, node.assigneeId) && <span className={s.retired} title={user.unknown || !node.assigneeId ? '담당자를 정해 주세요' : `${user.name} 퇴사 · 담당자를 정해 주세요`}>담당자 없음</span>}
                  {users.length > 0 && node.assigneeId && <Avatar user={user} size={20} />}
                </NodeTarget>
                <div className={s.track} style={{ width: tl }} onContextMenu={(e) => { if (e.target === e.currentTarget) emptyMenu(e) }}>
                  {bs && be ? (() => {
                    // 보기 범위 밖으로 나가는 부분은 잘라서 그리고, 잘린 쪽에 화살표 표시. 범위 밖에만 있으면 가장자리 표시로
                    const l0 = x(bs), r0 = x(be) + dw
                    if (r0 <= 0 || l0 >= tl) return (
                      <button type="button" className={cx(s.offRange, r0 <= 0 ? s.offLeft : s.offRight)} onClick={() => showNode(node, r0 <= 0 ? 'end' : 'start')}
                        data-hint={`${node.key} ${bs} ~ ${be}|보기 범위 밖 · 누르면 이 노드가 보이게 옮깁니다`}>{r0 <= 0 ? `← ${format(parseISO(be), 'M/d')} 마감` : `${format(parseISO(bs), 'M/d')} 시작 →`}</button>
                    )
                    const l = Math.max(0, l0), r = Math.min(tl, r0)
                    return <Bar node={node} space={space} nodes={nodes} sprints={sprints} start={bs} due={be} left={l} width={r - l}
                      cutLeft={l0 < 0} cutRight={r0 > tl} onShow={(side) => showNode(node, side)} flash={flash === node.id} isParent={kids.length > 0} mine={mine !== 'none' && mineRow} onDrag={bars.start} />
                  })()
                    : <button type="button" className={s.noDate} style={{ left: Math.max(0, x(today)) }} onClick={() => actions.editPeriod(node.id)}>일정 없음 · 눌러서 기간 지정</button>}
                </div>
              </div>
            )
          })}
          <button type="button" className={s.addRoot} onClick={() => actions.addRoot(undefined, space.id)}><Plus size={14} />새 루트 노드</button>
        </div>
      </div>
      <p className={s.hint}><Info size={13} aria-hidden="true" />막대를 끌면 일정 이동(하위 함께) · 막대 양 끝을 끌면 시작·마감 변경(상위 막대도) · 더블클릭 = 기간 편집 · 왼쪽 행을 끌어 행 사이에 놓기(오른쪽으로 끌면 하위로, 왼쪽으로 끌면 밖으로) · 행을 고르고 Tab = 하위로, Shift+Tab = 밖으로, Alt+↑↓ = 순서 · 우클릭 = 상위 노드 바꾸기 · 빈 곳 우클릭 = 그날 시작하는 새 노드 · 스프린트 띠 우클릭 = 스프린트 편집</p>
    </div>
  )
}

interface BarProps {
  node: Node; space: Space; nodes: Node[]; sprints: Sprint[]
  start: string; due: string; left: number; width: number; isParent: boolean; mine: boolean
  /** 보기 범위 밖으로 이어지는 쪽 */
  cutLeft?: boolean; cutRight?: boolean
  /** 잘린 쪽 화살표를 누르면 그쪽 끝이 보이게 범위를 옮긴다 */
  onShow?: (side: 'start' | 'end') => void
  /** 방금 옮겨 와서 잠깐 강조 */
  flash?: boolean
  onDrag: (e: RPointerEvent<HTMLElement>, node: Node, mode: BarMode) => void
}

/** 막대: 끌기 = 일정 이동(하위 함께), 왼쪽 끝 = 시작, 오른쪽 끝 = 마감 (상위 막대도 같다, 하위는 그대로), 더블클릭 = 기간 편집, 클릭 = 미리보기. 상위는 꺾쇠 요약 막대 + 진행률 */
function Bar({ node, space, nodes, sprints, start, due, left, width, isParent, mine, cutLeft, cutRight, onShow, flash, onDrag }: BarProps) {
  const actions = useNodeActions()
  const done = isDone(space, node)
  const progress = progressOf(nodes, space, node.id)
  const sp = sprintOf(sprints, { spaceId: node.spaceId, start })
  const presence = usePresenceOf(node.id)   // 다른 사람이 옮기거나 편집하는 중이면 테두리
  // 막대 색 = 상태 색 (칸반 카드·노드 칩과 같은 색)
  return (
    <NodeTarget nodeId={node.id} context="ganttBar" className={cx(s.bar, isParent && s.parentBar, done && s.barDone, mine && s.barMine, cutLeft && s.cutLeft, cutRight && s.cutRight, flash && s.barFlash, presence.length > 0 && s.busy, presence[0]?.mode === 'EDIT' && s.busyEdit)}
      style={{ left, width: Math.max(width, 6), '--p': `${Math.round((progress ?? 0) * 100)}%`, '--c': statusColor(space, node.stageId) } as CSSProperties}
      extra={{ onPointerDown: (e: RPointerEvent<HTMLElement>) => onDrag(e, node, 'move'), onDoubleClick: () => actions.editPeriod(node.id), 'aria-label': `${node.key} ${start}~${due}${sp ? ` · ${sp.name}` : ''}` }}>
      {!isParent && done && <Check size={12} strokeWidth={3} className={s.doneIc} aria-hidden="true" />}
      {!isParent && <span className={s.barText}>{node.title}</span>}
      {mine && <span className={s.meTag}>나</span>}
      {/* 마감이 보기 범위 밖이면 끝 손잡이 대신 이어짐 화살표 */}
      {cutRight
        ? <button type="button" className={s.cont} aria-label={`${node.key} 마감 쪽 보기`} data-hint="마감 쪽 보기|누르면 마감일이 보이게 옮깁니다"
            onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onShow?.('end') }}>›</button>
        : <span className={s.handle} onPointerDown={(e) => onDrag(e, node, 'end')} aria-hidden="true" />}
      {/* 시작이 보기 범위 밖이면 시작 손잡이 대신 이어짐 화살표 */}
      {cutLeft
        ? <button type="button" className={cx(s.cont, s.contLeft)} aria-label={`${node.key} 시작 쪽 보기`} data-hint="시작 쪽 보기|누르면 시작일이 보이게 옮깁니다"
            onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onShow?.('start') }}>‹</button>
        : <span className={cx(s.handle, s.handleStart)} onPointerDown={(e) => onDrag(e, node, 'start')} aria-hidden="true" />}
      {isParent && <span className={cx(s.barLabel, done && s.labelDone)}>{done && '✓ '}{node.title}{done ? ' · 완료' : progress !== null && ` · ${Math.round(progress * 100)}%`}</span>}
    </NodeTarget>
  )
}
