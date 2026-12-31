// 노드에 대한 모든 동작 (docs/nexus-canvas-web/old/react-spec/10-hooks-stores.md). 메뉴·드래그·버튼은 이것만 호출한다
// 규칙(재오픈·기간 보정·하위 이동)은 domain/nodeRules 로 미리 계산해 화면에 먼저 반영하고(낙관적), 서버 응답으로 맞춘다
import { useQueryClient } from '@tanstack/react-query'
import { errorText, fetchNodes, findNode, qk, send, useSpaces } from '@/domain/api'
import { optimistic, patchNodes } from '@/domain/cache'
import * as rules from '@/domain/nodeRules'
import type { NewNodeInput } from '@/domain/nodeRules'
import type { IsoDate, Node, Sprint } from '@/domain/types'
import { fromChanges, type NodeChanges, type NodeChangesDto } from '@/domain/wire'
import { toast } from '@/design/toast'
import { openThread } from '@/shared/openThread'
import { openDialog } from '@/stores/dialogs'
import { useUiStore } from '@/stores/ui'

type NodeFields = Partial<Pick<Node, 'title' | 'desc' | 'assigneeId' | 'priority'>>

export function useNodeActions() {
  const qc = useQueryClient()
  const spaces = useSpaces().data ?? []

  /** 노드가 속한 스페이스와 그 스페이스의 노드 목록 (캐시에 없으면 받아 온다) */
  async function ctx(id: string) {
    const found = await findNode(qc, spaces, id)
    const p = found && spaces.find((s) => s.id === found.spaceId)
    if (!found || !p) return null
    const nodes = await qc.ensureQueryData({ queryKey: qk.nodes(p.id), queryFn: () => fetchNodes(p.id) })
    return { p, nodes, node: nodes.find((n) => n.id === id) ?? found }
  }
  const reopenedToast = (reopened: Node[]) => {
    if (reopened.length) toast(`상위 노드 ${reopened.map((n) => n.key).join(', ')}이(가) 다시 열렸어요`, { kind: 'warn' })
  }
  /** 노드 쓰기 요청. 서버는 바뀐 노드 전부를 { created, updated, reopened }로 돌려준다 */
  const changes = (method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: unknown) => send<NodeChangesDto>(method, path, body).then(fromChanges)
  const run = (pid: string, changed: Node[], request: () => Promise<NodeChanges>) =>
    optimistic(qc, [qk.nodes(pid)], () => patchNodes(qc, changed), request, (res) => patchNodes(qc, res.updated))

  async function setStage(id: string, stageId: string) {
    const c = await ctx(id)
    if (!c) return
    const { updated, reopened } = rules.setStage(c.nodes, c.p, id, stageId)
    if (!updated.length) return
    await run(c.p.id, updated, () => changes('PATCH', `/nodes/${id}`, { stageId }))
    const st = rules.stageOf(c.p, stageId)
    toast(`${c.node.key} 상태를 '${st?.name}'(으)로 바꿨어요`, { kind: st?.done ? 'ok' : 'info' })
    reopenedToast(reopened)
  }

  /** 완료 ↔ 다시 열기 */
  async function toggleDone(id: string) {
    const c = await ctx(id)
    if (!c) return
    const done = c.p.stages.find((s) => s.done)
    await setStage(id, rules.isDone(c.p, c.node) || !done ? rules.reopenStageId(c.p) : done.id)
  }

  async function update(id: string, fields: NodeFields) {
    const c = await ctx(id)
    if (!c) return
    // 담당자 비우기(null)는 빈 문자열로 보낸다. 서버는 null을 "바꾸지 않음"으로 읽는다 (backend-api.md 노드 수정)
    const body = fields.assigneeId === null ? { ...fields, assigneeId: '' } : fields
    await run(c.p.id, [{ ...c.node, ...fields }], () => changes('PATCH', `/nodes/${id}`, body))
  }

  /** 기간 바꾸기. 시작 > 마감이면 보정, 하위 함께 이동 선택. 스프린트가 바뀌면 알려 준다 */
  async function setPeriod(id: string, start: IsoDate | null, due: IsoDate | null, withChildren = false) {
    const c = await ctx(id)
    if (!c) return
    const changed = rules.setPeriod(c.nodes, id, start, due, withChildren)
    const sprints = qc.getQueryData<Sprint[]>(qk.sprints(c.p.id)) ?? []
    const before = rules.sprintOf(sprints, c.node), after = rules.sprintOf(sprints, changed[0]!)
    await run(c.p.id, changed, () => changes('PUT', `/nodes/${id}/period`, { start, due, withChildren }))
    if (start && due && start > due) toast('시작일이 마감일보다 늦어 마감일을 시작일로 맞췄어요', { kind: 'warn' })
    if (before?.id !== after?.id) toast(`${c.node.key} 스프린트: ${before?.name ?? '백로그'} → ${after?.name ?? '백로그'}`)
  }

  /** 순서·상위 바꾸기 (간트 행 끌기): 대상 앞/뒤로 */
  async function move(movedId: string, targetId: string, after: boolean) {
    const c = await ctx(movedId)
    if (!c) return
    const res = rules.moveNode(c.nodes, c.p, movedId, targetId, after)
    if (!res) { toast('자기 하위 노드로는 옮길 수 없어요', { kind: 'warn' }); return }
    await run(c.p.id, res.updated, () => changes('POST', `/nodes/${movedId}/move`, { targetId, after }))
    reopenedToast(res.reopened)
  }
  /** 상위 바꾸기 (우클릭 "상위 노드 바꾸기"): parentId의 마지막 하위로. parentId가 null이면 루트 노드의 맨 뒤로 */
  async function moveUnder(movedId: string, parentId: string | null) {
    const c = await ctx(movedId)
    if (!c) return
    const lastRoot = rules.rootsOf(c.nodes, c.p.id).filter((n) => n.id !== movedId).at(-1)
    const res = parentId ? rules.moveInto(c.nodes, c.p, movedId, parentId) : lastRoot ? rules.moveNode(c.nodes, c.p, movedId, lastRoot.id, true) : null
    if (!res) { toast('그 노드 아래로는 옮길 수 없어요', { kind: 'warn' }); return }
    await run(c.p.id, res.updated, () => changes('POST', `/nodes/${movedId}/move`, parentId ? { targetId: parentId, inside: true } : { targetId: lastRoot!.id, after: true }))
    reopenedToast(res.reopened)
  }

  /** 노드 만들기 (창에서 부른다). 번호는 서버가 정하므로 응답을 받아 반영 */
  async function create(input: NewNodeInput, wrapId?: string): Promise<Node | undefined> {
    try {
      const { spaceId, near, ...fields } = input
      const res = wrapId
        ? await changes('POST', `/nodes/${wrapId}/wrap`, { title: input.title, assigneeId: input.assigneeId })
        : await changes('POST', `/spaces/${spaceId}/nodes`, { ...fields, ...(near ? { nearId: near.id, nearAfter: near.after } : {}) })
      patchNodes(qc, res.updated)
      const created = res.created[0] ?? res.updated[0]!
      toast(`${created.key} ${created.title} 을(를) 만들었어요`, { kind: 'ok' })
      reopenedToast(res.reopened)
      return created
    } catch (e) {
      toast(errorText(e, '노드를 만들지 못했어요'), { kind: 'warn' })
      return undefined
    }
  }

  /** 삭제 (소프트 삭제). 하위는 한 단계 위로 올라간다. 되돌리기 = 되살리기 */
  async function remove(id: string) {
    const c = await ctx(id)
    if (!c) return
    try {
      const res = await changes('DELETE', `/nodes/${id}`)
      qc.setQueryData<Node[]>(qk.nodes(c.p.id), (old) => old?.filter((n) => n.id !== id))
      patchNodes(qc, res.updated.filter((n) => n.id !== id && !n.deleted))
      void qc.invalidateQueries({ queryKey: qk.deletedNodes(c.p.id) })
      const peek = useUiStore.getState().peek
      if (peek?.kind === 'node' && peek.id === id) useUiStore.getState().closePeek()
      toast(`${c.node.key} ${c.node.title} 노드를 삭제했어요 (휴지통에서 1개월 동안 되살릴 수 있어요)`, { action: { label: '되돌리기', run: () => void restore(id, c.p.id) } })
    } catch (e) { toast(errorText(e, '노드를 삭제하지 못했어요'), { kind: 'warn' }) }
  }

  /** 되살리기. 원래 상위가 남아 있으면 그 아래 원래 자리로, 아니면 루트 노드로 */
  async function restore(id: string, spaceId: string) {
    try {
      const res = await changes('POST', `/nodes/${id}/restore`)
      patchNodes(qc, res.updated)
      void qc.invalidateQueries({ queryKey: qk.deletedNodes(spaceId) })
      const back = res.updated.find((n) => n.id === id)
      toast(`${back?.key ?? '노드'}을(를) 되살렸어요`, { kind: 'ok' })
    } catch (e) { toast(errorText(e, '노드를 되살리지 못했어요'), { kind: 'warn' }) }
  }

  const ui = useUiStore.getState
  const parentOf = (id: string) => qc.getQueriesData<Node[]>({ queryKey: ['spaces'] })
    .flatMap(([, d]) => d ?? []).find((n) => n.id === id)?.parentId ?? null

  return {
    open: (id: string) => ui().openPeek({ kind: 'node', id }),
    openThread,
    setStage, toggleDone, update, setPeriod, move, moveUnder, create, remove, restore,
    editPeriod: (id: string) => openDialog('nodePeriod', id),
    addTodo: (id: string, title: string) => openDialog('todoAdd', { title, nodeIds: [id] }),
    addChild: (id: string) => openDialog('nodeCreate', { parentId: id }),
    /** 같은 상위로, id 앞(after=false) 또는 뒤에 */
    addSibling: (id: string, after: boolean) => openDialog('nodeCreate', { parentId: parentOf(id), near: { id, after } }),
    openMove: (id: string) => openDialog('nodeMove', id),
    wrapInParent: (id: string) => openDialog('nodeCreate', { parentId: parentOf(id), wrapId: id }),
    /** 새 루트 노드. date가 있으면 그날 시작 */
    addRoot: (date?: IsoDate, spaceId?: string) => openDialog('nodeCreate', { parentId: null, start: date, spaceId }),
    toggleFamilyFocus: async (id: string) => {
      const c = await ctx(id)
      const root = c ? rules.rootOf(c.nodes, id) : null
      if (root) ui().toggleFamilyFocus(root.id)
    },
  }
}

export type NodeActions = ReturnType<typeof useNodeActions>
