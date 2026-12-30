// TodoRow: 두 줄. [체크] 제목 / 날짜(기간이면 3/14~3/17) · 체크리스트 진행(2/5) · 메모 표시 · 연결 노드 번호(최대 3 + +N). 체크 = 완료, 나머지 클릭 = 미리보기
import { CalendarArrowUp, ListChecks, StickyNote } from 'lucide-react'
import { Button } from '@/design/Button'
import { cx } from '@/design/cx'
import { Checkbox } from '@/design/inputs'
import { useFocuses } from '@/domain/api'
import { isOverdue } from '@/domain/todoRules'
import type { Focus } from '@/domain/types'
import { useNodeKeyOf } from '../node/useNodeKey'
import { todoDateText } from './todoMenu'
import { TodoTarget } from './TodoTarget'
import { todayIso, useTodoActions } from './useTodoActions'
import s from './todo.module.css'

export function TodoRow({ todo }: { todo: Focus }) {
  const actions = useTodoActions()
  const keyOf = useNodeKeyOf()
  const late = isOverdue(todo, todayIso())
  const shown = todo.nodeIds.slice(0, 3), more = todo.nodeIds.length - shown.length
  const cl = todo.checklist ?? [], clDone = cl.filter((c) => c.done).length
  return (
    <TodoTarget todoId={todo.id} context="row" className={cx(s.row, todo.done && s.done)}>
      <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className={s.check}>
        <Checkbox checked={todo.done} onChange={() => void actions.toggleDone(todo.id)} aria-label={`${todo.title} 완료`} />
      </span>
      <span className={s.body}>
        <span className={s.title}>{todo.title}</span>
        <span className={s.meta}>
          <span className={cx(late && s.late)}>{todoDateText(todo)}{late && ' · 밀림'}</span>
          {cl.length > 0 && <span className={cx(s.clCount, clDone === cl.length && s.clAll)} title="체크리스트"><ListChecks size={12} />{clDone}/{cl.length}</span>}
          {!!todo.memo?.trim() && <span className={s.memoMark} title="메모 있음"><StickyNote size={12} /></span>}
          {shown.map((id) => <b key={id} className={s.nid}>{keyOf(id)}</b>)}
          {more > 0 && <span>+{more}</span>}
        </span>
      </span>
    </TodoTarget>
  )
}

/** 밀린 Todo가 있을 때만 "밀린 N개 오늘로" */
export function OverdueToTodayButton() {
  const actions = useTodoActions()
  const n = (useFocuses().data ?? []).filter((t) => isOverdue(t, todayIso())).length
  if (!n) return null
  return <Button size="sm" icon={CalendarArrowUp} onClick={() => void actions.moveOverdueToToday()}>밀린 {n}개 오늘로</Button>
}
