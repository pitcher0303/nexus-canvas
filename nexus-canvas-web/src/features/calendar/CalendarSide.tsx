// CalendarSide: MiniCalendar(점 표시) + 선택한 날 일정: 할 일 · 한 줄 추가 · 이날 마감 노드 · 밀린 할 일
import { format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import { EmptyState } from '@/design/display'
import { TextInput } from '@/design/inputs'
import { useFocuses } from '@/domain/api'
import { isOverdue, todoOn } from '@/domain/todoRules'
import type { Node, Space } from '@/domain/types'
import { NodeChip } from '@/features/node/NodeChip'
import { OverdueToTodayButton, TodoRow } from '@/features/todo/TodoRow'
import { todayIso, useTodoActions } from '@/features/todo/useTodoActions'
import { weeksOfMonth } from './calendarLayout'
import s from './calendar.module.css'

interface Props {
  day: string
  /** 미니 달력이 보여 줄 달 (큰 달력이 보고 있는 날짜). 큰 달력을 넘기면 같이 넘어간다 */
  month: string
  /** 미니 달력 ‹ › : 큰 달력도 같이 옮긴다 */
  onMonth: (dir: -1 | 1) => void
  onPick: (d: string) => void
  nodes: Node[]
  space?: Space
}

export function CalendarSide({ day, month, onMonth, onPick, nodes }: Props) {
  const focuses = useFocuses().data ?? []
  const ta = useTodoActions()
  const [text, setText] = useState('')
  const mon = parseISO(month).getMonth()
  const hasItem = (d: string) => focuses.some((t) => todoOn(t, d)) || nodes.some((n) => n.due === d)
  const dayTodos = focuses.filter((t) => todoOn(t, day))
  const due = nodes.filter((n) => n.due === day)
  const overdue = focuses.filter((t) => isOverdue(t, todayIso()))
  const add = async () => { if (!text.trim()) return; const r = await ta.add({ title: text, date: day }); if (r) setText('') }
  return (
    <div className={s.sideBody}>
      <div className={s.miniHead}>
        <IconButton icon={ChevronLeft} size="sm" label="미니 달력 이전 달" onClick={() => onMonth(-1)} />
        <b>{format(parseISO(month), 'yyyy년 M월')}</b>
        <IconButton icon={ChevronRight} size="sm" label="미니 달력 다음 달" onClick={() => onMonth(1)} />
      </div>
      <div className={s.mini} role="grid" aria-label={`${format(parseISO(month), 'M월')} 미니 달력`}>
        {['일', '월', '화', '수', '목', '금', '토'].map((d) => <span key={d} className={s.miniDow}>{d}</span>)}
        {weeksOfMonth(month).flat().map((d) => (
          <button key={d} type="button" className={cx(s.miniDay, parseISO(d).getMonth() !== mon && s.other, d === day && s.selected, d === todayIso() && s.isToday)}
            onClick={() => onPick(d)} aria-label={d}>{parseISO(d).getDate()}{hasItem(d) && <i />}</button>
        ))}
      </div>
      <h3>{format(parseISO(day), 'M월 d일 (EEE)', { locale: ko })} 할 일</h3>
      {dayTodos.map((t) => <TodoRow key={t.id} todo={t} />)}
      {!dayTodos.length && <EmptyState text="할 일이 없어요" />}
      <div className={s.inline}>
        <TextInput value={text} placeholder="할 일 추가 (Enter)" aria-label="할 일 추가" onChange={(e) => setText(e.target.value)} onEnter={() => void add()} />
        <IconButton icon={SlidersHorizontal} label="기간·노드 지정" bordered onClick={() => ta.openQuickAdd({ title: text, date: day })} />
      </div>
      <h3>이날 마감</h3>
      {due.length ? <div className={s.chips}>{due.map((n) => <NodeChip key={n.id} nodeId={n.id} />)}</div> : <p className={s.none}>마감인 노드가 없어요</p>}
      <h3>밀린 할 일 <OverdueToTodayButton /></h3>
      {overdue.length ? overdue.map((t) => <TodoRow key={t.id} todo={t} />) : <p className={s.none}>밀린 할 일이 없어요</p>}
    </div>
  )
}
