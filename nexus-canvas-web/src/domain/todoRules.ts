// Todo 규칙 (docs/nexus-canvas-web/old/react-spec/01-domain-types.md, 05-todo.md). 순수 함수
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import type { Id, IsoDate, Todo } from './types'

const iso = (d: Date) => format(d, 'yyyy-MM-dd')
const shift = (d: IsoDate, days: number) => iso(addDays(parseISO(d), days))

export const todoEnd = (t: Todo) => t.end ?? t.date
export const isRange = (t: Todo) => !!t.end && t.end > t.date
export const todoOn = (t: Todo, day: IsoDate) => day >= t.date && day <= todoEnd(t)
/** 끝난 날이 오늘보다 앞인 미완료 Todo */
export const isOverdue = (t: Todo, today: IsoDate) => !t.done && todoEnd(t) < today

/** 제목 속 #노드ID 를 찾는다 ('#NX-12 확인' → ['NX-12']) */
export const nodeIdsInText = (text: string) => [...new Set([...text.matchAll(/(?:^|[^\w.])#([A-Z]+-\d+)/g)].map((m) => m[1]!))]

export interface NewTodoInput { title: string; date: IsoDate; end?: IsoDate | null; nodeIds?: string[] }
export interface AddResult { todo: Todo; duplicated: boolean }

/**
 * Todo 추가. 같은 날 같은 제목의 미완료 Todo가 있으면 새로 만들지 않고 연결 노드만 합친다.
 * 제목의 #노드ID도 연결로 넣는다. 종료일이 시작일보다 앞이거나 같으면 하루짜리로 본다
 */
export function addTodo(todos: Todo[], ownerId: Id, input: NewTodoInput, id: Id): AddResult {
  const title = input.title.trim()
  const links = [...new Set([...(input.nodeIds ?? []), ...nodeIdsInText(title)])]
  const dup = todos.find((t) => t.ownerId === ownerId && !t.done && t.title === title && t.date === input.date)
  if (dup) return { todo: { ...dup, nodeIds: [...new Set([...dup.nodeIds, ...links])] }, duplicated: true }
  const end = input.end && input.end > input.date ? input.end : null
  return { todo: { id, ownerId, title, date: input.date, end, done: false, nodeIds: links }, duplicated: false }
}

/** 날짜 옮기기. 기간 Todo는 길이를 유지한다 */
export function moveTodo(t: Todo, date: IsoDate): Todo {
  if (!isRange(t)) return { ...t, date, end: null }
  return { ...t, date, end: shift(date, differenceInCalendarDays(parseISO(t.end!), parseISO(t.date))) }
}

/** 밀린 Todo를 오늘로 (기간 Todo는 길이 유지). 바뀐 것만 돌려준다 */
export const overdueToToday = (todos: Todo[], today: IsoDate) => todos.filter((t) => isOverdue(t, today)).map((t) => moveTodo(t, today))
