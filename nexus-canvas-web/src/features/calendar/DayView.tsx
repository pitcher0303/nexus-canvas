// DayView: 할 일 / 이날 마감 / 진행 기간 중(몇 일째, 진행 막대) 3열
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { EmptyState, ProgressBar } from '@/design/display'
import { todoOn } from '@/domain/todoRules'
import type { Node, Space, Focus } from '@/domain/types'
import { NodeChip } from '@/features/node/NodeChip'
import { TodoRow } from '@/features/todo/TodoRow'
import s from './calendar.module.css'

export function DayView({ day, nodes, focuses }: { day: string; nodes: Node[]; focuses: Focus[]; space?: Space }) {
  const list = focuses.filter((t) => todoOn(t, day))
  const due = nodes.filter((n) => n.due === day)
  const going = nodes.filter((n) => n.start && n.due && n.start <= day && n.due > day)
  return (
    <div className={s.dayView}>
      <section><h3>할 일 {list.length}</h3>{list.length ? list.map((t) => <TodoRow key={t.id} todo={t} />) : <EmptyState text="할 일이 없어요" />}</section>
      <section><h3>이날 마감 {due.length}</h3>{due.length ? due.map((n) => <div key={n.id}><NodeChip nodeId={n.id} /></div>) : <EmptyState text="마감인 노드가 없어요" />}</section>
      <section>
        <h3>진행 기간 중 {going.length}</h3>
        {going.map((n) => {
          const total = differenceInCalendarDays(parseISO(n.due!), parseISO(n.start!)) + 1
          const nth = differenceInCalendarDays(parseISO(day), parseISO(n.start!)) + 1
          return <div key={n.id} className={s.going}><NodeChip nodeId={n.id} /><span>{nth}/{total}일째</span><ProgressBar value={nth / total} width={80} /></div>
        })}
        {!going.length && <EmptyState text="진행 중인 노드가 없어요" />}
      </section>
    </div>
  )
}
