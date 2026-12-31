// 가짜 API 쓰기 경로. 규칙은 domain/*Rules.ts 를 그대로 쓴다 (실제 서버도 같은 규칙)
import { http, HttpResponse, delay } from 'msw'
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import { createNode, isDone, merge, moveInto, moveNode, setPeriod, setStage, sprintOf, wrapInParent, type NewNodeInput } from '@/domain/nodeRules'
import { STATUS_COLORS } from '@/domain/statusColors'
import { addTodo, moveTodo, overdueToToday } from '@/domain/todoRules'
import type { Node, Sprint, Focus, SpaceRole } from '@/domain/types'
import { toChanges, toFocusDto, toNodeDto, toSpace } from '@/domain/wire'
import { logActivity } from './activity'
import { iso, ME, spaces, sprints, today, users } from './seed/base'
import { channels, messages } from './seed/chat'
import { nodes as seedNodes, focuses as seedTodos } from './seed/nodes'

const wait = () => delay(60)
// 쓰기가 반영되는 저장소. handlers.ts 의 조회도 이것을 본다
export const store = { nodes: [...seedNodes], focuses: [...seedTodos] }
let todoSeq = 100

const spaceOf = (spaceId: string) => spaces.find((p) => p.id === spaceId)
const isAdmin = (userId: string) => users.find((u) => u.id === userId)?.role === 'admin'
/** 퇴사자를 뺀 사용자 전부 (전체 공개 스페이스를 켤 때 넣는다) */
const activeUserIds = () => users.filter((u) => u.active !== false).map((u) => u.id)

/** 새 가입자를 전체 공개 스페이스마다 멤버로 넣는다 (스페이스 방 멤버도 같이). 가입 가짜 API가 부른다 */
export function joinOpenSpaces(userId: string) {
  for (const p of spaces.filter((x) => x.openToAll && !x.members.includes(userId))) {
    p.members = [...p.members, userId]
    for (const c of channels) if (c.spaceId === p.id && !c.members.includes(userId)) c.members = [...c.members, userId]
  }
}
/** 시작일을 start로 옮길 때 길이를 유지한 마감일 */
const shiftBy = (n: Node, start: string) =>
  n.start && n.due ? format(addDays(parseISO(start), differenceInCalendarDays(parseISO(n.due), parseISO(n.start))), 'yyyy-MM-dd') : start
const nodeById = (id: string) => store.nodes.find((n) => n.id === id)

/** 저장 + 스레드 열림/닫힘 맞추기 (노드 완료 = 스레드 종료) */
function save(changed: Node[]) {
  store.nodes = merge(store.nodes, changed)
  for (const n of changed) {
    const th = channels.find((c) => c.nodeId === n.id)
    const p = spaceOf(n.spaceId)
    if (th && p) th.closed = isDone(p, n)
  }
  return changed
}

const bad = (msg: string, status = 400) => HttpResponse.json({ message: msg }, { status })
/** 스테이지 색은 정해진 목록 안의 값만 받는다 (그 밖의 값은 버리고 기본색) */
const okColor = (color?: string) => (color && STATUS_COLORS.some((c) => c.value === color) ? { color } : {})

type NodePatch = Partial<Pick<Node, 'title' | 'desc' | 'assigneeId' | 'priority' | 'stageId'>>
type PeriodBody = { start: string | null; due: string | null; withChildren?: boolean }
type TodoPatch = Partial<Pick<Focus, 'title' | 'done' | 'date' | 'end' | 'nodeIds' | 'memo' | 'checklist'>>

export const mutationHandlers = [
  // 노드 필드 수정. statusId가 있으면 재오픈 규칙 적용. 응답 = 바뀐 노드 목록
  http.patch<{ id: string }, NodePatch>('/api/nodes/:id', async ({ params, request }) => {
    await wait()
    const node = nodeById(params.id), body = await request.json()
    const p = node && spaceOf(node.spaceId)
    if (!node || !p) return bad('없는 노드', 404)
    const { stageId, ...fields } = body
    // 서버처럼 assigneeId ''는 담당자 비우기, null·없음은 바꾸지 않음
    if (fields.assigneeId === '') fields.assigneeId = null
    else if (fields.assigneeId == null) delete fields.assigneeId
    let changed: Node[] = [{ ...node, ...fields }], reopened: Node[] = []
    if (stageId && stageId !== node.stageId) ({ updated: changed, reopened } = setStage(merge(store.nodes, changed), p, node.id, stageId))
    const stName = (id: string) => p.stages.find((x) => x.id === id)?.name ?? id
    if (stageId && stageId !== node.stageId) logActivity(node.id, `상태를 ${stName(node.stageId)} → ${stName(stageId)}(으)로 바꿨습니다`)
    if (fields.assigneeId === null && node.assigneeId) logActivity(node.id, '담당자를 비웠습니다')
    if (fields.assigneeId && fields.assigneeId !== node.assigneeId) logActivity(node.id, `담당자를 ${users.find((u) => u.id === fields.assigneeId)?.name ?? fields.assigneeId}님으로 바꿨습니다`)
    return HttpResponse.json(toChanges({ updated: save(changed), reopened }))
  }),
  http.put<{ id: string }, PeriodBody>('/api/nodes/:id/period', async ({ params, request }) => {
    await wait()
    const { start, due, withChildren } = await request.json()
    if (!nodeById(params.id)) return bad('없는 노드', 404)
    return HttpResponse.json(toChanges({ updated: save(setPeriod(store.nodes, params.id, start, due, withChildren)), reopened: [] }))
  }),
  // 노드 만들기 (서버: POST /spaces/:sid/nodes). 응답 = { created, updated, reopened }
  http.post<{ sid: string }, Omit<NewNodeInput, 'spaceId' | 'near'> & { nearId?: string; nearAfter?: boolean }>('/api/spaces/:sid/nodes', async ({ params, request }) => {
    await wait()
    const { nearId, nearAfter, ...rest } = await request.json(), p = spaceOf(params.sid)
    if (!p || !rest.title?.trim()) return bad('제목과 스페이스가 필요합니다')
    const res = createNode(store.nodes, p, { ...rest, spaceId: p.id, parentId: rest.parentId ?? null, ...(nearId ? { near: { id: nearId, after: nearAfter !== false } } : {}) })
    save(res.updated)
    // 서버처럼: 메시지로 만든 노드면 그 방에 시스템 메시지
    const origin = rest.originMessageId ? messages.find((m) => m.id === rest.originMessageId) : undefined
    if (origin) {
      const quote = origin.text.replace(/([@#])\[([^\]]*)\]\([^)]*\)/g, '$1$2').replace(/\s+/g, ' ').trim().slice(0, 30) || '파일'
      messages.push({ id: `sys-${Date.now()}`, channelId: origin.channelId, userId: ME, kind: 'system', systemType: 'node_created', at: new Date().toISOString(), files: [], replyTo: null, readBy: 0,
        text: `${users.find((u) => u.id === ME)?.name ?? ''}님이 '${quote}' 메시지로 #[${res.created.key}](${res.created.id}) 노드를 만들었습니다` })
    }
    return HttpResponse.json(toChanges({ ...res, created: [res.created] }), { status: 201 })
  }),
  http.post<{ id: string }, { targetId: string; after?: boolean; inside?: boolean }>('/api/nodes/:id/move', async ({ params, request }) => {
    await wait()
    const { targetId, after, inside } = await request.json(), node = nodeById(params.id)
    const space = node && spaceOf(node.spaceId)!
    const res = node && space && (inside ? moveInto(store.nodes, space, params.id, targetId) : moveNode(store.nodes, space, params.id, targetId, after !== false))
    if (!res) return bad('옮길 수 없는 위치입니다')
    save(res.updated)
    return HttpResponse.json(toChanges(res))
  }),
  http.post<{ id: string }, { title: string; assigneeId: string | null }>('/api/nodes/:id/wrap', async ({ params, request }) => {
    await wait()
    const body = await request.json(), node = nodeById(params.id)
    const res = node && wrapInParent(store.nodes, spaceOf(node.spaceId)!, params.id, body)
    if (!res) return bad('없는 노드', 404)
    save(res.updated)
    return HttpResponse.json(toChanges({ ...res, created: [res.created] }), { status: 201 })
  }),

  // 프로젝트 만들기: 키(영문 2~5, 중복 불가) + 기본 컬럼 3개 + #키-general 채널
  // openToAll: 전체 공개(활성 사용자 전부가 멤버). 전역 관리자만 (서버와 같다)
  http.post<never, { name: string; key: string; desc?: string; memberIds?: string[]; openToAll?: boolean }>('/api/spaces', async ({ request }) => {
    await wait()
    const b = await request.json(), key = b.key?.trim().toUpperCase()
    if (!b.name?.trim() || !/^[A-Z]{2,5}$/.test(key ?? '')) return bad('이름과 영문 2~5자 키가 필요합니다')
    if (spaces.some((p) => p.key === key)) return bad('이미 쓰는 키입니다', 409)
    if (b.openToAll && !isAdmin(ME)) return bad('전체 공개 스페이스는 관리자만 만들 수 있습니다', 403)
    const members = [...new Set([ME, ...(b.memberIds ?? []), ...(b.openToAll ? activeUserIds() : [])])]
    const p = { id: `p${Date.now().toString(36)}`, key: key!, name: b.name.trim(), desc: b.desc ?? '', pinned: false, members,
      ...(b.openToAll ? { openToAll: true } : {}),
      stages: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'done', name: '완료', done: true }] }
    spaces.push(p)
    channels.push({ id: `ch-${p.id}`, type: 'channel', spaceId: p.id, name: `${key!.toLowerCase()}-general`, members: [...members], unread: 0, muted: false, hidden: false })
    return HttpResponse.json(toSpace(p), { status: 201 })
  }),
  // 즐겨찾기 · 이름 · 설명
  http.patch<{ pid: string }, { pinned?: boolean; name?: string; desc?: string; openToAll?: boolean }>('/api/spaces/:pid', async ({ params, request }) => {
    await wait()
    const p = spaceOf(params.pid), b = await request.json()
    if (!p) return bad('없는 스페이스', 404)
    if (b.name !== undefined && !b.name.trim()) return bad('이름이 필요합니다')
    if (b.openToAll !== undefined && b.openToAll !== !!p.openToAll) {   // 켜기만 된다 (끌 수 없다)
      if (!b.openToAll) return bad('전체 공개는 끌 수 없습니다')
      if (!isAdmin(ME) || toSpace(p).members.find((m) => m.userId === ME)?.role !== 'MANAGER') return bad('스페이스 관리자이면서 관리자여야 합니다', 403)
      p.openToAll = true
      p.members = [...new Set([...p.members, ...activeUserIds()])]
      for (const c of channels) if (c.spaceId === p.id) c.members = [...p.members]
    }
    Object.assign(p, b.name !== undefined ? { name: b.name.trim() } : {}, b.desc !== undefined ? { desc: b.desc } : {}, b.pinned !== undefined ? { pinned: b.pinned } : {})
    return HttpResponse.json(toSpace(p))
  }),
  // 멤버 바꾸기. 스페이스 방 멤버도 같이 맞춘다
  http.put<{ pid: string }, { memberIds: string[] }>('/api/spaces/:pid/members', async ({ params, request }) => {
    await wait()
    const p = spaceOf(params.pid), { memberIds } = await request.json()
    if (!p || !memberIds.length) return bad('멤버가 필요합니다')
    if (p.openToAll && p.members.some((x) => !memberIds.includes(x))) return bad('전체 공개 스페이스에서는 멤버를 뺄 수 없습니다')
    p.members = [...new Set(memberIds)]
    for (const c of channels) if (c.spaceId === p.id) c.members = [...p.members]
    return HttpResponse.json(toSpace(p))
  }),

  // 멤버 역할 (관리자 ↔ 멤버). 마지막 관리자는 멤버로 바꿀 수 없다 (서버와 같다)
  http.patch<{ pid: string; uid: string }, { role: SpaceRole }>('/api/spaces/:pid/members/:uid', async ({ params, request }) => {
    await wait()
    const p = spaceOf(params.pid), { role } = await request.json()
    if (!p || !p.members.includes(params.uid)) return bad('없는 멤버', 404)
    const roles = Object.fromEntries(toSpace(p).members.map((m) => [m.userId, m.role])) as Record<string, SpaceRole>
    roles[params.uid] = role
    if (!Object.values(roles).includes('MANAGER')) return bad('스페이스에는 관리자가 한 명 이상 있어야 합니다')
    p.roles = roles
    return HttpResponse.json(toSpace(p))
  }),
  // 보관(읽기 전용) · 보관 해제
  ...(['put', 'delete'] as const).map((m) => http[m]<{ pid: string }>('/api/spaces/:pid/archive', async ({ params }) => {
    await wait()
    const p = spaceOf(params.pid)
    if (!p) return bad('없는 스페이스', 404)
    p.archived = m === 'put'
    return HttpResponse.json(toSpace(p))
  })),
  // 노드 삭제(소프트 삭제: 하위는 한 단계 위로) · 휴지통 · 되살리기 (상위가 지워졌으면 루트 노드로)
  http.delete<{ id: string }>('/api/nodes/:id', async ({ params }) => {
    await wait()
    const node = nodeById(params.id)
    if (!node || node.deleted) return bad('없는 노드', 404)
    const kids = store.nodes.filter((n) => n.parentId === node.id && !n.deleted).map((n) => ({ ...n, parentId: node.parentId }))
    save([{ ...node, deleted: true }, ...kids])
    return HttpResponse.json(toChanges({ updated: [{ ...node, deleted: true }, ...kids], reopened: [] }))
  }),
  http.get<{ sid: string }>('/api/spaces/:sid/nodes/deleted', async ({ params }) => {
    await wait()
    return HttpResponse.json(store.nodes.filter((n) => n.spaceId === params.sid && n.deleted).map(toNodeDto))
  }),
  http.post<{ id: string }>('/api/nodes/:id/restore', async ({ params }) => {
    await wait()
    const node = nodeById(params.id)
    if (!node?.deleted) return bad('되살릴 노드가 없습니다', 404)
    const parentAlive = !!node.parentId && !!store.nodes.find((n) => n.id === node.parentId && !n.deleted)
    const back = { ...node, deleted: false, parentId: parentAlive ? node.parentId : null }
    save([back])
    return HttpResponse.json(toChanges({ updated: [back], reopened: [] }))
  }),

  // 스테이지 추가(맨 뒤) · 수정(이름·색·완료·자리) · 삭제. 서버와 같은 규칙: 완료 스테이지는 하나, 지운 스테이지의 노드는 첫 스테이지로
  http.post<{ pid: string }, { name?: string; color?: string }>('/api/spaces/:pid/stages', async ({ params, request }) => {
    await wait()
    const p = spaceOf(params.pid), b = await request.json()
    if (!p) return bad('없는 스페이스', 404)
    if (!b.name?.trim()) return bad('스테이지 이름이 필요합니다')
    p.stages.push({ id: `st${Date.now().toString(36)}${p.stages.length}`, name: b.name.trim(), ...okColor(b.color) })
    return HttpResponse.json(toSpace(p), { status: 201 })
  }),
  http.patch<{ pid: string; sid: string }, { name?: string; color?: string; done?: boolean; position?: number }>('/api/spaces/:pid/stages/:sid', async ({ params, request }) => {
    await wait()
    const p = spaceOf(params.pid), b = await request.json(), st = p?.stages.find((x) => x.id === params.sid)
    if (!p || !st) return bad('없는 스테이지', 404)
    if (b.name !== undefined && !b.name.trim()) return bad('스테이지 이름이 필요합니다')
    if (b.name !== undefined) st.name = b.name.trim()
    if (b.color !== undefined) { delete st.color; Object.assign(st, okColor(b.color)) }
    if (b.done === true) st.done = true
    if (b.done === false) {   // 완료 스테이지는 여러 개일 수 있고 하나 이상 남아야 한다
      if (st.done && p.stages.filter((x) => x.done).length <= 1) return bad('완료 스테이지는 하나 이상 있어야 합니다')
      delete st.done
    }
    if (b.position !== undefined) { p.stages.splice(p.stages.indexOf(st), 1); p.stages.splice(Math.max(0, Math.min(b.position, p.stages.length)), 0, st) }
    return HttpResponse.json(toSpace(p))
  }),
  http.delete<{ pid: string; sid: string }>('/api/spaces/:pid/stages/:sid', async ({ params }) => {
    await wait()
    const p = spaceOf(params.pid), st = p?.stages.find((x) => x.id === params.sid)
    if (!p || !st) return bad('없는 스테이지', 404)
    if (p.stages.length <= 1) return bad('스테이지는 하나 이상 있어야 합니다')
    if (st.done && p.stages.filter((x) => x.done).length <= 1) return bad('마지막 완료 스테이지는 지울 수 없습니다')
    p.stages = p.stages.filter((x) => x !== st)
    // 완료 스테이지의 노드는 남은 완료 스테이지로 (완료 상태 유지), 아니면 첫 스테이지로
    const target = st.done ? p.stages.find((x) => x.done)! : p.stages[0]!
    save(store.nodes.filter((n) => n.spaceId === p.id && n.stageId === st.id).map((n) => ({ ...n, stageId: target.id })))
    return HttpResponse.json(toSpace(p))
  }),

  // 스프린트 추가 · 수정 · 삭제 (삭제 시 속한 노드: 그대로 / 다음 스프린트로 / 백로그로)
  http.post<{ pid: string }, Omit<Sprint, 'id' | 'spaceId'>>('/api/spaces/:pid/sprints', async ({ params, request }) => {
    await wait()
    const b = await request.json()
    if (!b.name?.trim() || !b.start || !b.end || b.start > b.end) return bad('이름과 올바른 기간이 필요합니다')
    const sp: Sprint = { id: `s${Date.now().toString(36)}`, spaceId: params.pid, name: b.name.trim(), start: b.start, end: b.end }
    sprints.push(sp)
    return HttpResponse.json(sp, { status: 201 })
  }),
  http.put<{ id: string }, Omit<Sprint, 'id' | 'spaceId'>>('/api/sprints/:id', async ({ params, request }) => {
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
    const next = sprints.filter((x) => x.spaceId === sp.spaceId && x.start > sp.start).sort((a, b) => a.start.localeCompare(b.start))[0]
    let changed: Node[] = []
    if (how === 'backlog') changed = mine.map((n) => ({ ...n, start: null, due: null }))
    if (how === 'next' && next) changed = mine.flatMap((n) => setPeriod(merge(store.nodes, changed), n.id, next.start, shiftBy(n, next.start), false))
    save(changed)
    sprints.splice(sprints.indexOf(sp), 1)
    return HttpResponse.json({ removed: sp, changed: changed.map(toNodeDto) })
  }),

  // Todo 추가. 같은 날 같은 제목이면 연결만 합친다. 응답 = { todo, duplicated }
  http.post<never, { title: string; date: string; end?: string | null; nodeIds?: string[] }>('/api/focuses', async ({ request }) => {
    await wait()
    const input = await request.json()
    if (!input.title?.trim() || !input.date) return bad('할 일과 날짜가 필요합니다')
    const res = addTodo(store.focuses, ME, input, `t${++todoSeq}`)
    store.focuses = res.duplicated ? store.focuses.map((t) => (t.id === res.todo.id ? res.todo : t)) : [...store.focuses, res.todo]
    return HttpResponse.json({ focus: toFocusDto(res.todo), duplicated: res.duplicated }, { status: res.duplicated ? 200 : 201 })
  }),
  // Todo 수정. date만 오면 길이를 유지하며 옮긴다
  http.patch<{ id: string }, TodoPatch>('/api/focuses/:id', async ({ params, request }) => {
    await wait()
    const body = await request.json(), t = store.focuses.find((x) => x.id === params.id)
    if (!t) return bad('없는 Todo', 404)
    let next: Focus = body.date !== undefined && body.end === undefined ? moveTodo(t, body.date) : { ...t }
    if (body.date !== undefined) next.date = body.date
    if (body.end !== undefined) next.end = body.end
    if (body.title !== undefined) next.title = body.title.trim()
    if (body.done !== undefined) next.done = body.done
    if (body.nodeIds !== undefined) next.nodeIds = [...new Set(body.nodeIds)]
    if (body.memo !== undefined) next.memo = body.memo
    if (body.checklist !== undefined) next.checklist = body.checklist.filter((c) => c.text.trim())
    if (next.end && next.end <= next.date) next = { ...next, end: null }
    store.focuses = store.focuses.map((x) => (x.id === t.id ? next : x))
    return HttpResponse.json(toFocusDto(next))
  }),
  http.delete<{ id: string }>('/api/focuses/:id', async ({ params }) => {
    await wait()
    store.focuses = store.focuses.filter((t) => t.id !== params.id)
    return new HttpResponse(null, { status: 204 })
  }),
  http.post('/api/focuses/overdue-to-today', async () => {
    await wait()
    const moved = overdueToToday(store.focuses.filter((t) => t.ownerId === ME), iso(today()))
    store.focuses = store.focuses.map((t) => moved.find((m) => m.id === t.id) ?? t)
    return HttpResponse.json(moved.map(toFocusDto))
  }),
]

/** 테스트용: 저장소를 처음 데이터로 */
const initialSpaces = spaces.map((p) => ({ ...p, members: [...p.members] }))
const initialStages = spaces.map((p) => p.stages.map((s) => ({ ...s })))
const initialSprints = sprints.map((s) => ({ ...s }))
export function resetStore() {
  sprints.splice(0, sprints.length, ...initialSprints.map((s) => ({ ...s })))
  store.nodes = [...seedNodes]
  store.focuses = [...seedTodos]
  spaces.splice(0, spaces.length, ...initialSpaces.map((p, i) => ({ ...p, members: [...p.members], stages: initialStages[i]!.map((s) => ({ ...s })) })))
}
