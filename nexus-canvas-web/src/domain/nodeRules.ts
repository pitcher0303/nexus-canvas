// 노드 규칙 (docs/nexus-canvas-web/old/react-spec/01-domain-types.md "규칙", 목업 js/store.js 이식). 서버·클라이언트가 같이 쓰는 순수 함수
// 입력 배열을 바꾸지 않고, 바뀐 노드만 돌려준다
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import { between, RANK_MAX_LENGTH, spread } from './rankKey'
import type { IsoDate, Node, Space, Sprint, Stage } from './types'

/** 형제 순서: 순서 키의 문자열 사전순 (숫자·로캘 비교가 아니다. 서버와 같은 순서여야 한다) */
export const byRank = (a: Pick<Node, 'rank'>, b: Pick<Node, 'rank'>) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0)

export const childrenOf = (nodes: Node[], id: string) => nodes.filter((n) => n.parentId === id).sort(byRank)
export const rootsOf = (nodes: Node[], spaceId: string) => nodes.filter((n) => n.spaceId === spaceId && !n.parentId).sort(byRank)

/** 하위 전체 (손자 포함, 트리 순서) */
export function descendantsOf(nodes: Node[], id: string): Node[] {
  return childrenOf(nodes, id).flatMap((c) => [c, ...descendantsOf(nodes, c.id)])
}

/** 상위 체인 (루트 노드부터 바로 위 상위까지) */
export function ancestorsOf(nodes: Node[], id: string): Node[] {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const out: Node[] = []
  for (let n = byId.get(id); n?.parentId; ) {
    n = byId.get(n.parentId)
    if (!n || out.includes(n)) break   // 끊긴 상위·순환 방어
    out.unshift(n)
  }
  return out
}

export const rootOf = (nodes: Node[], id: string) => ancestorsOf(nodes, id)[0] ?? nodes.find((n) => n.id === id)

export const stageOf = (space: Space, stageId: string): Stage | undefined => space.stages.find((s) => s.id === stageId)
export const isDone = (space: Space, node: Node) => !!stageOf(space, node.stageId)?.done

/** 진행률 0~1. 하위가 없으면 null (그리지 않음) */
export function progressOf(nodes: Node[], space: Space, id: string): number | null {
  const all = descendantsOf(nodes, id)
  return all.length ? all.filter((n) => isDone(space, n)).length / all.length : null
}

/** 다시 열 때 갈 상태: 첫 번째 다음의 미완료 상태(보통 '진행 중'), 없으면 첫 상태 */
export const reopenStageId = (space: Space) =>
  (space.stages.find((s, i) => i > 0 && !s.done) ?? space.stages[0]!).id

/** 재오픈 규칙: id 노드가 열린 상태일 때, 완료된 상위 체인을 모두 다시 연다. 바뀐 상위만 돌려준다 */
export function reopenAncestors(nodes: Node[], space: Space, id: string): Node[] {
  const to = reopenStageId(space)
  return ancestorsOf(nodes, id).filter((a) => isDone(space, a)).map((a) => ({ ...a, stageId: to }))
}

export interface Change { updated: Node[]; reopened: Node[] }

/** 상태 바꾸기. 미완료가 되면 상위 재오픈. updated에는 자신 + 다시 열린 상위가 들어간다 */
export function setStage(nodes: Node[], space: Space, id: string, stageId: string): Change {
  const node = nodes.find((n) => n.id === id)
  if (!node || node.stageId === stageId || !stageOf(space, stageId)) return { updated: [], reopened: [] }
  const self = { ...node, stageId }
  const reopened = stageOf(space, stageId)!.done ? [] : reopenAncestors(nodes, space, id)
  return { updated: [self, ...reopened], reopened }
}

/** 스프린트는 저장하지 않고 시작일이 속한 스프린트로 정한다 */
export const sprintOf = (sprints: Sprint[], node: Pick<Node, 'spaceId' | 'start'>) =>
  (node.start ? sprints.find((s) => s.spaceId === node.spaceId && node.start! >= s.start && node.start! <= s.end) : undefined) ?? null

const shift = (d: IsoDate | null, days: number) => (d ? format(addDays(parseISO(d), days), 'yyyy-MM-dd') : null)

/** 기간 보정: 시작 > 마감이면 마감을 시작으로 */
export function fixPeriod(start: IsoDate | null, due: IsoDate | null): [IsoDate | null, IsoDate | null] {
  return start && due && start > due ? [start, start] : [start, due]
}

/**
 * 기간 바꾸기. withChildren이면 시작일이 움직인 날 수만큼 하위 전체도 옮긴다 (상위 이동 규칙).
 * 시작이 없던 노드는 하위를 옮기지 않는다
 */
export function setPeriod(nodes: Node[], id: string, start: IsoDate | null, due: IsoDate | null, withChildren = false): Node[] {
  const node = nodes.find((n) => n.id === id)
  if (!node) return []
  const [s, e] = fixPeriod(start, due)
  const self = { ...node, start: s, due: e }
  if (!withChildren || !node.start || !s) return [self]
  const days = differenceInCalendarDays(parseISO(s), parseISO(node.start))
  if (days === 0) return [self]
  return [self, ...descendantsOf(nodes, id).map((c) => ({ ...c, start: shift(c.start, days), due: shift(c.due, days) }))]
}

/** 다음 노드 번호: 스페이스 안에서 가장 큰 번호 + 1 (실제 번호는 서버가 정한다. 낙관적 갱신·가짜 API용) */
export const nextNumber = (nodes: Node[], space: Space) =>
  nodes.filter((n) => n.spaceId === space.id).reduce((m, n) => Math.max(m, n.number), 0) + 1

/**
 * 같은 상위 형제 목록에서 node를 target 앞/뒤로 넣는다. 옮긴 노드의 순서 키 하나만 이웃 키 사이 값으로 바뀐다.
 * 키가 너무 길어지면 같은 상위의 형제 전체를 다시 고르게 나눈다 (드물다)
 */
function placeAmong(nodes: Node[], node: Node, target: Node | null, after: boolean): Node[] {
  const sibs = (node.parentId ? childrenOf(nodes, node.parentId) : rootsOf(nodes, node.spaceId)).filter((x) => x.id !== node.id)
  const at = target ? sibs.findIndex((x) => x.id === target.id) : -1
  const i = at < 0 ? sibs.length : at + (after ? 1 : 0)
  let rank: string | null = null
  try { rank = between(sibs[i - 1]?.rank ?? null, sibs[i]?.rank ?? null) } catch { /* 이웃 키가 어긋나 있으면 아래에서 다시 나눈다 */ }
  if (rank && rank.length <= RANK_MAX_LENGTH) return [{ ...node, rank }]
  sibs.splice(i, 0, node)
  const keys = spread(sibs.length)
  return sibs.map((x, k) => ({ ...x, rank: keys[k]! })).filter((x) => x.id === node.id || x.rank !== nodes.find((n) => n.id === x.id)?.rank)
}

export interface NewNodeInput {
  /** null = 담당자 없음 */
  spaceId: string; title: string; desc?: string; assigneeId: string | null
  priority?: Node['priority']; start?: IsoDate | null; due?: IsoDate | null
  parentId: string | null
  /** 형제 사이에 넣을 때 기준 노드. 없으면 맨 뒤 */
  near?: { id: string; after: boolean }
  /** 이 메시지로 만든 노드 (서버로만 보낸다. 규칙 계산에는 쓰지 않는다) */
  originMessageId?: string
}

export interface CreateResult { created: Node; updated: Node[]; reopened: Node[] }

/**
 * 노드 만들기. 기간이 없으면 기준 노드(near 또는 상위)의 기간을 물려받는다.
 * 새 노드는 열린 상태라 완료된 상위 체인을 다시 연다.
 * updated = 새 노드 + 순서가 바뀐 형제 + 다시 열린 상위 (이 배열을 그대로 저장하면 된다)
 */
export function createNode(nodes: Node[], space: Space, input: NewNodeInput, id?: string): CreateResult {
  const number = nextNumber(nodes, space), key = `${space.key}-${number}`
  id ??= key   // 가짜 API는 내부 ID를 번호와 같게 둔다. 실제 서버는 아무 문자열을 정한다
  const base = nodes.find((n) => n.id === (input.near?.id ?? input.parentId))
  const hasPeriod = input.start != null || input.due != null
  const [start, due] = fixPeriod(hasPeriod ? input.start ?? null : base?.start ?? null, hasPeriod ? input.due ?? null : base?.due ?? null)
  const node: Node = {
    id, key, number, spaceId: space.id, title: input.title.trim(), desc: input.desc ?? '', parentId: input.parentId, rank: '',
    stageId: space.stages[0]!.id, assigneeId: input.assigneeId, priority: input.priority ?? 'mid', start, due,
  }
  const all = [...nodes, node]
  const placed = placeAmong(all, node, input.near ? all.find((n) => n.id === input.near!.id) ?? null : null, input.near?.after ?? true)
  const reopened = isDone(space, node) ? [] : reopenAncestors(all, space, id)
  return { created: placed.find((n) => n.id === id)!, updated: [...placed, ...reopened], reopened }
}

/**
 * 순서·상위 바꾸기: moved를 target 앞/뒤로. 상위가 다르면 target의 상위 아래로 옮긴다.
 * 자기 하위로는 옮길 수 없다(null). 옮긴 노드가 열려 있으면 새 상위 체인을 다시 연다
 */
export function moveNode(nodes: Node[], space: Space, movedId: string, targetId: string, after: boolean): Change | null {
  const m = nodes.find((n) => n.id === movedId), t = nodes.find((n) => n.id === targetId)
  if (!m || !t || m.id === t.id || descendantsOf(nodes, m.id).some((d) => d.id === t.id)) return null
  const reparent = m.parentId !== t.parentId
  const moved = { ...m, parentId: t.parentId }
  const all = nodes.map((n) => (n.id === m.id ? moved : n))
  const placed = placeAmong(all, moved, t, after)
  const reopened = reparent && !isDone(space, m) ? reopenAncestors(all, space, m.id) : []
  return { updated: [...placed, ...reopened], reopened }
}

/**
 * 상위 아래로 넣기: moved를 parent의 마지막 하위로 옮긴다. 자기 자신이나 자기 하위 안으로는 옮길 수 없다(null).
 * 상위가 바뀌고 옮긴 노드가 열려 있으면 새 상위 체인을 다시 연다
 */
export function moveInto(nodes: Node[], space: Space, movedId: string, parentId: string): Change | null {
  const m = nodes.find((n) => n.id === movedId), p = nodes.find((n) => n.id === parentId)
  if (!m || !p || m.id === p.id || descendantsOf(nodes, m.id).some((d) => d.id === p.id)) return null
  const reparent = m.parentId !== p.id
  const moved = { ...m, parentId: p.id }
  const all = nodes.map((n) => (n.id === m.id ? moved : n))
  const placed = placeAmong(all, moved, null, true)
  const reopened = reparent && !isDone(space, m) ? reopenAncestors(all, space, m.id) : []
  return { updated: [...placed, ...reopened], reopened }
}
/** 새 상위로 묶기: id 자리에 새 노드를 만들고 id를 그 아래로 옮긴다. 새 노드는 id의 기간을 물려받는다 */
export function wrapInParent(nodes: Node[], space: Space, id: string, input: Omit<NewNodeInput, 'parentId' | 'near' | 'spaceId'>): CreateResult | null {
  const node = nodes.find((n) => n.id === id)
  if (!node) return null
  const res = createNode(nodes, space, { ...input, spaceId: space.id, parentId: node.parentId, near: { id, after: false } })
  const all = merge(nodes, [res.created, ...res.updated])
  const child = { ...all.find((n) => n.id === id)!, parentId: res.created.id, rank: between(null, null) }
  return { ...res, updated: [...res.updated.filter((n) => n.id !== id), child] }
}

/** 바뀐 노드를 원래 목록에 합친다 (없던 노드는 뒤에 붙임) */
export function merge(nodes: Node[], changed: Node[]): Node[] {
  const map = new Map(changed.map((n) => [n.id, n]))
  const out = nodes.map((n) => map.get(n.id) ?? n)
  for (const n of changed) if (!nodes.some((x) => x.id === n.id)) out.push(n)
  return out
}
