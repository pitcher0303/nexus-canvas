// CalendarPage (docs/nexus-canvas-web/old/react-spec/09-pages.md): 머리(이동·필터·일/주/월) + 달력 ↔ 일정 패널(Splitter 'calendar')
import { addDays, addMonths, differenceInCalendarDays, format, parseISO } from 'date-fns'
import { ChevronLeft, ChevronRight, CircleCheck, EyeOff, PanelLeft, SquareKanban, UserRound } from 'lucide-react'
import { useState, type PointerEvent } from 'react'
import { Button, IconButton } from '@/design/Button'
import { FilterChip, SegmentedControl } from '@/design/choice'
import { useMe, useNodes, useSpaces, useFocuses, useUsers } from '@/domain/api'
import { isDone } from '@/domain/nodeRules'
import { isRange, todoEnd } from '@/domain/todoRules'
import { useNodeActions } from '@/features/node/useNodeActions'
import { statusColor } from '@/features/node/useNodeInfo'
import { useTodoActions } from '@/features/todo/useTodoActions'
import { elementAt, usePointerDrag } from '@/hooks/usePointerDrag'
import { useSplitWidth } from '@/hooks/useSplitter'
import { Splitter } from '@/shared/Splitter'
import { useUiStore } from '@/stores/ui'
import { useViewState } from '@/stores/viewState'
import { CalendarSide } from './CalendarSide'
import { layoutWeek, weekOf, weeksOfMonth, type Span } from './calendarLayout'
import { DayView } from './DayView'
import { WeekRow, type BarGrab } from './WeekRow'
import { YearMonthPicker } from './YearMonthPicker'
import s from './calendar.module.css'

type View = 'day' | 'week' | 'month'
const iso = (d: Date) => format(d, 'yyyy-MM-dd')
const shift = (d: string, n: number) => iso(addDays(parseISO(d), n))

export function CalendarPage() {
  const today = iso(new Date())
  // 보던 상태는 다른 메뉴에 갔다 와도 유지
  const [view, setView] = useViewState<View>('calendar:view', 'month')
  const [anchor, setAnchor] = useViewState('calendar:anchor', today)
  const [selected, setSelected] = useViewState('calendar:selected', today)
  const [f, setF] = useViewState('calendar:filter', { todo: true, node: true, mine: false, hideDone: false })
  const [side, setSide] = useViewState('calendar:side', true)
  const [openWeeks, setOpenWeeks] = useState<Record<string, boolean>>({})
  const pid = useUiStore((st) => st.currentSpaceId)
  const space = (useSpaces().data ?? []).find((p) => p.id === pid)
  const nodes = useNodes(pid).data ?? []
  const focuses = useFocuses().data ?? []
  const users = useUsers().data ?? []
  const me = useMe().data
  const na = useNodeActions()
  const ta = useTodoActions()
  const sideWidth = useSplitWidth('calendar', 340)

  const doneNode = (n: (typeof nodes)[number]) => !!space && isDone(space, n)
  const shownNodes = !f.node ? [] : nodes.filter((n) => n.start && n.due && (!f.mine || n.assigneeId === me?.id) && (!f.hideDone || !doneNode(n)))
  const shownTodos = !f.todo ? [] : focuses
  const spans: Span[] = [
    ...shownNodes.map((n): Span => ({ id: n.id, kind: 'node', start: n.start!, end: n.due! })),
    ...shownTodos.filter(isRange).map((t): Span => ({ id: t.id, kind: 'todo', start: t.date, end: todoEnd(t) })),
  ]
  const singles = shownTodos.filter((t) => !isRange(t))
  const maps = {
    nodeById: new Map(nodes.map((n) => [n.id, n])), todoById: new Map(focuses.map((t) => [t.id, t])), userById: new Map(users.map((u) => [u.id, u])),
    colorOf: (n: (typeof nodes)[number]) => (space ? statusColor(space, n.stageId) : 'var(--pri)'), isDoneNode: doneNode,
  }

  // 막대 끌기: 막대의 어디를 잡았든 놓은 날이 새 시작일이 된다 (노드는 하위 함께, 기간 Todo는 길이 유지)
  const drag = usePointerDrag<BarGrab, string>({
    findTarget: (x, y) => { const el = elementAt(x, y, '[data-day]'); return el ? { el, data: el.dataset.day! } : null },
    onDrop: (g, t) => {
      if (!t) return
      if (g.kind === 'todo') {
        const td = focuses.find((x) => x.id === g.id)
        if (td && td.date !== t.data) void ta.moveTo(td.id, t.data)
        return
      }
      const n = nodes.find((x) => x.id === g.id)
      const days = n?.start ? differenceInCalendarDays(parseISO(t.data), parseISO(n.start)) : 0
      if (n?.start && n.due && days) void na.setPeriod(n.id, t.data, shift(n.due, days), true)
    },
  })
  const onDrag = (e: PointerEvent<HTMLElement>, g: BarGrab) => drag(e, g)
  const step = (dir: number) => setAnchor(iso(view === 'month' ? addMonths(parseISO(anchor), dir) : addDays(parseISO(anchor), dir * (view === 'week' ? 7 : 1))))
  const goToday = () => { setAnchor(today); setSelected(today) }
  // 날짜를 고르면 선택만 바뀐다(다른 달 날짜여도 보던 달 유지). 일 보기일 때만 그 날짜로 옮긴다
  const pick = (d: string) => { setSelected(d); if (view === 'day') setAnchor(d) }
  const title = view === 'month' ? format(parseISO(anchor), 'yyyy년 M월')
    : view === 'week' ? `${format(parseISO(weekOf(anchor)[0]!), 'M월 d일')} ~ ${format(parseISO(weekOf(anchor)[6]!), 'M월 d일')}`
    : format(parseISO(anchor), 'yyyy년 M월 d일')
  const weeks = view === 'month' ? weeksOfMonth(anchor) : [weekOf(anchor)]
  const month = parseISO(anchor).getMonth()

  return (
    <div className={s.page}>
      <div className={s.head}>
        <IconButton icon={ChevronLeft} label="이전" bordered onClick={() => step(-1)} />
        <IconButton icon={ChevronRight} label="다음" bordered onClick={() => step(1)} />
        <h1>{title}</h1>
        <YearMonthPicker value={anchor} onPick={(d) => { setAnchor(d); if (view === 'day') setSelected(d) }} />
        <Button size="sm" onClick={goToday}>오늘</Button>
        <span style={{ flex: 1 }} />
        <FilterChip active={f.todo} onToggle={() => setF({ ...f, todo: !f.todo })} color="var(--todo)" icon={CircleCheck}>Todo</FilterChip>
        <FilterChip active={f.node} onToggle={() => setF({ ...f, node: !f.node })} icon={SquareKanban}>노드</FilterChip>
        <FilterChip active={f.mine} onToggle={() => setF({ ...f, mine: !f.mine })} color="var(--mine)" icon={UserRound}>내 노드만</FilterChip>
        <FilterChip active={f.hideDone} onToggle={() => setF({ ...f, hideDone: !f.hideDone })} color="#64748b" icon={EyeOff}>완료 노드 숨기기</FilterChip>
        <SegmentedControl label="보기" value={view} onChange={(v) => { setView(v); if (v === 'day') setAnchor(selected) }} items={[['day', '일'], ['week', '주'], ['month', '월']]} />
        <IconButton icon={PanelLeft} label={side ? '패널 숨기기' : '패널 보기'} active={side} onClick={() => setSide(!side)} />
      </div>
      <div className={s.split}>
        {side && <>
          <aside className={s.side} style={{ width: sideWidth }} aria-label="일정 패널"><CalendarSide day={selected} month={anchor} onMonth={(dir) => setAnchor(iso(addMonths(parseISO(anchor), dir)))} onPick={pick} nodes={nodes} space={space} /></aside>
          <Splitter storageKey="calendar" defaultWidth={340} min={280} max={560} side="left" />
        </>}
        <div className={s.main}>
          {view === 'day' ? <DayView day={anchor} nodes={shownNodes} focuses={shownTodos} space={space} /> : (
            <div className={s.cal}>
              <div className={s.dow}>{['일', '월', '화', '수', '목', '금', '토'].map((d) => <span key={d}>{d}</span>)}</div>
              {weeks.map((w) => {
                const open = !!openWeeks[w[0]!] || view === 'week'
                return (
                  <div key={w[0]}>
                    <WeekRow week={w} placed={layoutWeek(w, spans)} singles={singles} {...maps} month={view === 'month' ? month : undefined}
                      today={today} selected={selected} maxLanes={open ? null : 3} tall={view === 'week'}
                      onSelect={pick} onAdd={(d) => ta.openQuickAdd({ date: d })} onDrag={onDrag}
                      onMore={() => setOpenWeeks({ ...openWeeks, [w[0]!]: true })} />
                    {view === 'month' && openWeeks[w[0]!] && <button type="button" className={s.fold} onClick={() => setOpenWeeks({ ...openWeeks, [w[0]!]: false })}>접기</button>}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
