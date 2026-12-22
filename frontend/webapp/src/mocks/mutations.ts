// 가짜 API 쓰기 경로. 규칙은 domain/*Rules.ts 를 그대로 쓴다 (실제 서버도 같은 규칙)
import { http, HttpResponse, delay } from 'msw'
import { createNode, isDone, merge, moveNode, setPeriod, setStatus, wrapInParent, type NewNodeInput } from '@/domain/nodeRules'
import { addTodo, moveTodo, overdueToToday } from '@/domain/todoRules'
import type { Node, Todo } from '@/domain/types'
import { iso, ME, projects, today } from './seed/base'
import { channels } from './seed/chat'
import { nodes as seedNodes, todos as seedTodos } from './seed/nodes'

const wait = () => delay(60)
// 쓰기가 반영되는 저장소. handlers.ts 의 조회도 이것을 본다
export const store = { nodes: [...seedNodes], todos: [...seedTodos] }
let todoSeq = 100

const projectOf = (projectId: string) => projects.find((p) => p.id === projectId)
const nodeById = (id: string) => store.nodes.find((n) => n.id === id)

/** 저장 + 스레드 열림/닫힘 맞추기 (노드 완료 = 스레드 종료) */
function save(changed: Node[]) {
  store.nodes = merge(store.nodes, changed)
  for (const n of changed) {
    const th = channels.find((c) => c.nodeId === n.id)
    const p = projectOf(n.projectId)
    if (th && p) th.closed = isDone(p, n)
  }
  return changed
}

const bad = (msg: string, status = 400) => HttpResponse.json({ message: msg }, { status })

type NodePatch = Partial<Pick<Node, 'title' | 'desc' | 'assigneeId' | 'priority' | 'statusId'>>
type PeriodBody = { start: string | null; due: string | null; withChildren?: boolean }
type TodoPatch = Partial<Pick<Todo, 'title' | 'done' | 'date' | 'end' | 'nodeIds'>>

export const mutationHandlers = [
  // 노드 필드 수정. statusId가 있으면 재오픈 규칙 적용. 응답 = 바뀐 노드 목록
  http.patch<{ id: string }, NodePatch>('/api/nodes/:id', async ({ params, request }) => {
    await wait()
    const node = nodeById(params.id), body = await request.json()
    const p = node && projectOf(node.projectId)
    if (!node || !p) return bad('없는 노드', 404)
    const { statusId, ...fields } = body
    let changed: Node[] = [{ ...node, ...fields }]
    if (statusId && statusId !== node.statusId) changed = setStatus(merge(store.nodes, changed), p, node.id, statusId).updated
    return HttpResponse.json(save(changed))
  }),
  http.put<{ id: string }, PeriodBody>('/api/nodes/:id/period', async ({ params, request }) => {
    await wait()
    const { start, due, withChildren } = await request.json()
    if (!nodeById(params.id)) return bad('없는 노드', 404)
    return HttpResponse.json(save(setPeriod(store.nodes, params.id, start, due, withChildren)))
  }),
  // 노드 만들기. 응답 = { created, updated, reopened }
  http.post<never, NewNodeInput>('/api/nodes', async ({ request }) => {
    await wait()
    const input = await request.json(), p = projectOf(input.projectId)
    if (!p || !input.title?.trim()) return bad('제목과 프로젝트가 필요합니다')
    const res = createNode(store.nodes, p, input)
    save(res.updated)
    return HttpResponse.json(res, { status: 201 })
  }),
  http.post<{ id: string }, { targetId: string; after: boolean }>('/api/nodes/:id/move', async ({ params, request }) => {
    await wait()
    const { targetId, after } = await request.json(), node = nodeById(params.id)
    const res = node && moveNode(store.nodes, projectOf(node.projectId)!, params.id, targetId, after)
    if (!res) return bad('옮길 수 없는 위치입니다')
    save(res.updated)
    return HttpResponse.json(res)
  }),
  http.post<{ id: string }, { title: string; assigneeId: string }>('/api/nodes/:id/wrap', async ({ params, request }) => {
    await wait()
    const body = await request.json(), node = nodeById(params.id)
    const res = node && wrapInParent(store.nodes, projectOf(node.projectId)!, params.id, body)
    if (!res) return bad('없는 노드', 404)
    save(res.updated)
    return HttpResponse.json(res, { status: 201 })
  }),

  // Todo 추가. 같은 날 같은 제목이면 연결만 합친다. 응답 = { todo, duplicated }
  http.post<never, { title: string; date: string; end?: string | null; nodeIds?: string[] }>('/api/todos', async ({ request }) => {
    await wait()
    const input = await request.json()
    if (!input.title?.trim() || !input.date) return bad('할 일과 날짜가 필요합니다')
    const res = addTodo(store.todos, ME, input, `t${++todoSeq}`)
    store.todos = res.duplicated ? store.todos.map((t) => (t.id === res.todo.id ? res.todo : t)) : [...store.todos, res.todo]
    return HttpResponse.json(res, { status: res.duplicated ? 200 : 201 })
  }),
  // Todo 수정. date만 오면 길이를 유지하며 옮긴다
  http.patch<{ id: string }, TodoPatch>('/api/todos/:id', async ({ params, request }) => {
    await wait()
    const body = await request.json(), t = store.todos.find((x) => x.id === params.id)
    if (!t) return bad('없는 Todo', 404)
    let next: Todo = body.date !== undefined && body.end === undefined ? moveTodo(t, body.date) : { ...t }
    if (body.date !== undefined) next.date = body.date
    if (body.end !== undefined) next.end = body.end
    if (body.title !== undefined) next.title = body.title.trim()
    if (body.done !== undefined) next.done = body.done
    if (body.nodeIds !== undefined) next.nodeIds = [...new Set(body.nodeIds)]
    if (next.end && next.end <= next.date) next = { ...next, end: null }
    store.todos = store.todos.map((x) => (x.id === t.id ? next : x))
    return HttpResponse.json(next)
  }),
  http.delete<{ id: string }>('/api/todos/:id', async ({ params }) => {
    await wait()
    store.todos = store.todos.filter((t) => t.id !== params.id)
    return new HttpResponse(null, { status: 204 })
  }),
  http.post('/api/todos/overdue-to-today', async () => {
    await wait()
    const moved = overdueToToday(store.todos.filter((t) => t.ownerId === ME), iso(today()))
    store.todos = store.todos.map((t) => moved.find((m) => m.id === t.id) ?? t)
    return HttpResponse.json(moved)
  }),
]

/** 테스트용: 저장소를 처음 데이터로 */
export function resetStore() {
  store.nodes = [...seedNodes]
  store.todos = [...seedTodos]
}
