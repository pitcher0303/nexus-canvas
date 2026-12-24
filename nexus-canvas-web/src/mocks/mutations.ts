// 가짜 API 쓰기 경로. 규칙은 domain/*Rules.ts 를 그대로 쓴다 (실제 서버도 같은 규칙)
import { http, HttpResponse, delay } from 'msw'
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import { createNode, isDone, merge, moveNode, setPeriod, setStatus, sprintOf, wrapInParent, type NewNodeInput } from '@/domain/nodeRules'
import { STATUS_COLORS } from '@/domain/statusColors'
import { addTodo, moveTodo, overdueToToday } from '@/domain/todoRules'
import type { Node, Sprint, Todo } from '@/domain/types'
import { logActivity } from './activity'
import { iso, ME, projects, sprints, today, users } from './seed/base'
import { channels } from './seed/chat'
import { nodes as seedNodes, todos as seedTodos } from './seed/nodes'

const wait = () => delay(60)
// 쓰기가 반영되는 저장소. handlers.ts 의 조회도 이것을 본다
export const store = { nodes: [...seedNodes], todos: [...seedTodos] }
let todoSeq = 100

const projectOf = (projectId: string) => projects.find((p) => p.id === projectId)
/** 시작일을 start로 옮길 때 길이를 유지한 마감일 */
const shiftBy = (n: Node, start: string) =>
  n.start && n.due ? format(addDays(parseISO(start), differenceInCalendarDays(parseISO(n.due), parseISO(n.start))), 'yyyy-MM-dd') : start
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
type TodoPatch = Partial<Pick<Todo, 'title' | 'done' | 'date' | 'end' | 'nodeIds' | 'memo' | 'checklist'>>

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
    const stName = (id: string) => p.statuses.find((x) => x.id === id)?.name ?? id
    if (statusId && statusId !== node.statusId) logActivity(node.id, `상태를 ${stName(node.statusId)} → ${stName(statusId)}(으)로 바꿨습니다`)
    if (fields.assigneeId && fields.assigneeId !== node.assigneeId) logActivity(node.id, `담당자를 ${users.find((u) => u.id === fields.assigneeId)?.name ?? fields.assigneeId}님으로 바꿨습니다`)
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
    if (!p || !input.title?.trim()) return bad('제목과 스페이스가 필요합니다')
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

  // 프로젝트 만들기: 키(영문 2~5, 중복 불가) + 기본 컬럼 3개 + #키-general 채널
  http.post<never, { name: string; key: string; desc?: string; members?: string[] }>('/api/projects', async ({ request }) => {
    await wait()
    const b = await request.json(), key = b.key?.trim().toUpperCase()
    if (!b.name?.trim() || !/^[A-Z]{2,5}$/.test(key ?? '')) return bad('이름과 영문 2~5자 키가 필요합니다')
    if (projects.some((p) => p.key === key)) return bad('이미 쓰는 키입니다', 409)
    const members = [...new Set([ME, ...(b.members ?? [])])]
    const p = { id: `p${Date.now().toString(36)}`, key: key!, name: b.name.trim(), desc: b.desc ?? '', pinned: false, members,
      statuses: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'done', name: '완료', done: true }] }
    projects.push(p)
    channels.push({ id: `ch-${p.id}`, type: 'channel', projectId: p.id, name: `${key!.toLowerCase()}-general`, members: [...members], unread: 0, muted: false, hidden: false })
    return HttpResponse.json(p, { status: 201 })
  }),
  // 즐겨찾기 · 이름 · 설명
  http.patch<{ pid: string }, { pinned?: boolean; name?: string; desc?: string }>('/api/projects/:pid', async ({ params, request }) => {
    await wait()
    const p = projectOf(params.pid), b = await request.json()
    if (!p) return bad('없는 스페이스', 404)
    if (b.name !== undefined && !b.name.trim()) return bad('이름이 필요합니다')
    Object.assign(p, b.name !== undefined ? { name: b.name.trim() } : {}, b.desc !== undefined ? { desc: b.desc } : {}, b.pinned !== undefined ? { pinned: b.pinned } : {})
    return HttpResponse.json(p)
  }),
  // 멤버 바꾸기. 프로젝트 채널 멤버도 같이 맞춘다
  http.put<{ pid: string }, { members: string[] }>('/api/projects/:pid/members', async ({ params, request }) => {
    await wait()
    const p = projectOf(params.pid), { members } = await request.json()
    if (!p || !members.length) return bad('멤버가 필요합니다')
    p.members = [...new Set(members)]
    for (const c of channels) if (c.projectId === p.id) c.members = [...p.members]
    return HttpResponse.json(p)
  }),

  // 칸반 컬럼(상태) 바꾸기. 없어진 컬럼의 노드는 첫 컬럼으로. 완료 컬럼은 하나만
  http.put<{ pid: string }, { statuses: { id: string; name: string; done?: boolean; color?: string }[] }>('/api/projects/:pid/statuses', async ({ params, request }) => {
    await wait()
    const p = projectOf(params.pid), { statuses } = await request.json()
    if (!p || !statuses.length || statuses.some((s) => !s.name.trim())) return bad('스테이지 이름이 필요합니다')
    if (statuses.filter((s) => s.done).length !== 1) return bad('완료 스테이지는 하나여야 합니다')
    const keep = new Set(statuses.map((s) => s.id))
    // 색은 정해진 목록 안의 값만 받는다 (그 밖의 값은 버리고 기본색)
    p.statuses = statuses.map((s) => ({ id: s.id, name: s.name.trim(), ...(s.done ? { done: true } : {}), ...(s.color && STATUS_COLORS.some((c) => c.value === s.color) ? { color: s.color } : {}) }))
    const moved = store.nodes.filter((n) => n.projectId === p.id && !keep.has(n.statusId)).map((n) => ({ ...n, statusId: statuses[0]!.id }))
    save(moved)
    return HttpResponse.json({ project: p, moved })
  }),

  // 스프린트 추가 · 수정 · 삭제 (삭제 시 속한 노드: 그대로 / 다음 스프린트로 / 백로그로)
  http.post<{ pid: string }, Omit<Sprint, 'id' | 'projectId'>>('/api/projects/:pid/sprints', async ({ params, request }) => {
    await wait()
    const b = await request.json()
    if (!b.name?.trim() || !b.start || !b.end || b.start > b.end) return bad('이름과 올바른 기간이 필요합니다')
    const sp: Sprint = { id: `s${Date.now().toString(36)}`, projectId: params.pid, name: b.name.trim(), start: b.start, end: b.end }
    sprints.push(sp)
    return HttpResponse.json(sp, { status: 201 })
  }),
  http.put<{ id: string }, Omit<Sprint, 'id' | 'projectId'>>('/api/sprints/:id', async ({ params, request }) => {
    await wait()
    const b = await request.json(), sp = sprints.find((x) => x.id === params.id)
    if (!sp || !b.name?.trim() || b.start > b.end) return bad('이름과 올바른 기간이 필요합니다')
    Object.assign(sp, { name: b.name.trim(), start: b.start, end: b.end })
    return HttpResponse.json(sp)
  }),
  http.delete<{ id: string }>('/api/sprints/:id', async ({ params, request }) => {
    await wait()
    const how = new URL(request.url).searchParams.get('nodes') ?? 'keep'
    const sp = sprints.find((x) => x.id === params.id)
    if (!sp) return bad('없는 스프린트', 404)
    const mine = store.nodes.filter((n) => sprintOf([sp], n)?.id === sp.id)
    const next = sprints.filter((x) => x.projectId === sp.projectId && x.start > sp.start).sort((a, b) => a.start.localeCompare(b.start))[0]
    let changed: Node[] = []
    if (how === 'backlog') changed = mine.map((n) => ({ ...n, start: null, due: null }))
    if (how === 'next' && next) changed = mine.flatMap((n) => setPeriod(merge(store.nodes, changed), n.id, next.start, shiftBy(n, next.start), false))
    save(changed)
    sprints.splice(sprints.indexOf(sp), 1)
    return HttpResponse.json({ removed: sp.id, changed })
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
    if (body.memo !== undefined) next.memo = body.memo
    if (body.checklist !== undefined) next.checklist = body.checklist.filter((c) => c.text.trim())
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
const initialProjects = projects.map((p) => ({ ...p, members: [...p.members] }))
const initialStatuses = projects.map((p) => p.statuses.map((s) => ({ ...s })))
const initialSprints = sprints.map((s) => ({ ...s }))
export function resetStore() {
  sprints.splice(0, sprints.length, ...initialSprints.map((s) => ({ ...s })))
  store.nodes = [...seedNodes]
  store.todos = [...seedTodos]
  projects.splice(0, projects.length, ...initialProjects.map((p, i) => ({ ...p, members: [...p.members], statuses: initialStatuses[i]!.map((s) => ({ ...s })) })))
}
