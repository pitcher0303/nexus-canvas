// 노드에 대한 모든 동작 (docs/nexus-canvas-web/old/react-spec/10-hooks-stores.md). 메뉴·드래그·버튼은 이것만 호출한다
// 규칙(재오픈·기간 보정·하위 이동)은 domain/nodeRules 로 미리 계산해 화면에 먼저 반영하고(낙관적), 서버 응답으로 맞춘다
import { useQueryClient } from '@tanstack/react-query'
import { api, projectOfNodeId, qk, send, useProjects } from '@/domain/api'
import { optimistic, patchNodes } from '@/domain/cache'
import * as rules from '@/domain/nodeRules'
import type { CreateResult, NewNodeInput } from '@/domain/nodeRules'
import type { IsoDate, Node, Sprint } from '@/domain/types'
import { toast } from '@/design/toast'
import { openThread } from '@/shared/openThread'
import { openDialog } from '@/stores/dialogs'
import { useUiStore } from '@/stores/ui'

type NodeFields = Partial<Pick<Node, 'title' | 'desc' | 'assigneeId' | 'priority'>>

export function useNodeActions() {
  const qc = useQueryClient()
  const projects = useProjects().data ?? []

  /** 노드가 속한 프로젝트와 그 프로젝트의 노드 목록 (캐시에 없으면 받아 온다) */
  async function ctx(id: string) {
    const p = projectOfNodeId(projects, id)
    if (!p) return null
    const nodes = await qc.ensureQueryData({ queryKey: qk.nodes(p.id), queryFn: () => api<Node[]>(`/projects/${p.id}/nodes`) })
    const node = nodes.find((n) => n.id === id)
    return node ? { p, nodes, node } : null
  }
  const reopenedToast = (reopened: Node[]) => {
    if (reopened.length) toast(`상위 노드 ${reopened.map((n) => n.id).join(', ')}이(가) 다시 열렸어요`, { kind: 'warn' })
  }
  const run = (pid: string, changed: Node[], request: () => Promise<Node[]>) =>
    optimistic(qc, [qk.nodes(pid)], () => patchNodes(qc, changed), request, (res) => patchNodes(qc, res))

  async function setStatus(id: string, statusId: string) {
    const c = await ctx(id)
    if (!c) return
    const { updated, reopened } = rules.setStatus(c.nodes, c.p, id, statusId)
    if (!updated.length) return
    await run(c.p.id, updated, () => send<Node[]>('PATCH', `/nodes/${id}`, { statusId }))
    const st = rules.statusOf(c.p, statusId)
    toast(`${id} 상태를 '${st?.name}'(으)로 바꿨어요`, { kind: st?.done ? 'ok' : 'info' })
    reopenedToast(reopened)
  }

  /** 완료 ↔ 다시 열기 */
  async function toggleDone(id: string) {
    const c = await ctx(id)
    if (!c) return
    const done = c.p.statuses.find((s) => s.done)
    await setStatus(id, rules.isDone(c.p, c.node) || !done ? rules.reopenStatusId(c.p) : done.id)
  }

  async function update(id: string, fields: NodeFields) {
    const c = await ctx(id)
    if (!c) return
    await run(c.p.id, [{ ...c.node, ...fields }], () => send<Node[]>('PATCH', `/nodes/${id}`, fields))
  }

  /** 기간 바꾸기. 시작 > 마감이면 보정, 하위 함께 이동 선택. 스프린트가 바뀌면 알려 준다 */
  async function setPeriod(id: string, start: IsoDate | null, due: IsoDate | null, withChildren = false) {
    const c = await ctx(id)
    if (!c) return
    const changed = rules.setPeriod(c.nodes, id, start, due, withChildren)
    const sprints = qc.getQueryData<Sprint[]>(qk.sprints(c.p.id)) ?? []
    const before = rules.sprintOf(sprints, c.node), after = rules.sprintOf(sprints, changed[0]!)
    await run(c.p.id, changed, () => send<Node[]>('PUT', `/nodes/${id}/period`, { start, due, withChildren }))
    if (start && due && start > due) toast('시작일이 마감일보다 늦어 마감일을 시작일로 맞췄어요', { kind: 'warn' })
    if (before?.id !== after?.id) toast(`${id} 스프린트: ${before?.name ?? '백로그'} → ${after?.name ?? '백로그'}`)
  }

  /** 순서·상위 바꾸기 (간트 행 끌기) */
  async function move(movedId: string, targetId: string, after: boolean) {
    const c = await ctx(movedId)
    if (!c) return
    const res = rules.moveNode(c.nodes, c.p, movedId, targetId, after)
    if (!res) { toast('자기 하위 노드로는 옮길 수 없어요', { kind: 'warn' }); return }
    await run(c.p.id, res.updated, () => send<rules.Change>('POST', `/nodes/${movedId}/move`, { targetId, after }).then((r) => r.updated))
    reopenedToast(res.reopened)
  }

  /** 노드 만들기 (창에서 부른다). 번호는 서버가 정하므로 응답을 받아 반영 */
  async function create(input: NewNodeInput, wrapId?: string): Promise<Node | undefined> {
    try {
      const res = wrapId
        ? await send<CreateResult>('POST', `/nodes/${wrapId}/wrap`, { title: input.title, assigneeId: input.assigneeId, desc: input.desc })
        : await send<CreateResult>('POST', '/nodes', input)
      patchNodes(qc, res.updated)
      toast(`${res.created.id} ${res.created.title} 을(를) 만들었어요`, { kind: 'ok' })
      reopenedToast(res.reopened)
      return res.created
    } catch {
      toast('노드를 만들지 못했어요', { kind: 'warn' })
      return undefined
    }
  }

  const ui = useUiStore.getState
  const parentOf = (id: string) => qc.getQueriesData<Node[]>({ queryKey: ['projects'] })
    .flatMap(([, d]) => d ?? []).find((n) => n.id === id)?.parentId ?? null

  return {
    open: (id: string) => ui().openPeek({ kind: 'node', id }),
    openThread,
    setStatus, toggleDone, update, setPeriod, move, create,
    editPeriod: (id: string) => openDialog('nodePeriod', id),
    addTodo: (id: string, title: string) => openDialog('todoAdd', { title, nodeIds: [id] }),
    addChild: (id: string) => openDialog('nodeCreate', { parentId: id }),
    /** 같은 상위로, id 앞(after=false) 또는 뒤에 */
    addSibling: (id: string, after: boolean) => openDialog('nodeCreate', { parentId: parentOf(id), near: { id, after } }),
    wrapInParent: (id: string) => openDialog('nodeCreate', { parentId: parentOf(id), wrapId: id }),
    /** 새 루트 노드. date가 있으면 그날 시작 */
    addRoot: (date?: IsoDate, projectId?: string) => openDialog('nodeCreate', { parentId: null, start: date, projectId }),
    toggleFamilyFocus: async (id: string) => {
      const c = await ctx(id)
      const root = c ? rules.rootOf(c.nodes, id) : null
      if (root) ui().toggleFamilyFocus(root.id)
    },
  }
}

export type NodeActions = ReturnType<typeof useNodeActions>
