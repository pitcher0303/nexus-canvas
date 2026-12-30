// TodoContextMenu 항목 + Todo 날짜 글자. Todo가 보이는 모든 곳이 같은 메뉴를 쓴다
import { format, parseISO } from 'date-fns'
import { ArrowRight, CalendarArrowUp, Check, ExternalLink, Link2, RotateCcw, Trash2 } from 'lucide-react'
import { isRange } from '@/domain/todoRules'
import type { Focus } from '@/domain/types'
import type { MenuItem } from '@/shared/contextMenu'
import { todayIso, tomorrowIso, type TodoActions } from './useTodoActions'

export function todoMenuItems(a: TodoActions, t: Focus): MenuItem[] {
  return [
    { icon: ExternalLink, label: 'Todo 상세', kbd: 'Enter', run: () => a.open(t.id) },
    t.done
      ? { icon: RotateCcw, label: '완료 되돌리기', run: () => void a.toggleDone(t.id) }
      : { icon: Check, label: '완료', run: () => void a.toggleDone(t.id) },
    { icon: CalendarArrowUp, label: '오늘로 옮기기', disabled: t.date === todayIso(), run: () => void a.moveTo(t.id, todayIso()) },
    { icon: ArrowRight, label: '내일로 미루기', disabled: t.date === tomorrowIso(), run: () => void a.moveTo(t.id, tomorrowIso()) },
    { icon: Link2, label: '연결 노드 편집…', run: () => a.editLinks(t.id) },
    'separator',
    { icon: Trash2, label: '삭제', danger: true, run: () => void a.remove(t.id) },
  ]
}

const md = (d: string) => format(parseISO(d), 'M/d')
/** '3/14' 또는 기간이면 '3/14~3/17' */
export const todoDateText = (t: Focus) => (isRange(t) ? `${md(t.date)}~${md(t.end!)}` : md(t.date))
