// 간트 왼쪽 행 끌기 (아웃라이너 방식): 세로 위치 = 어느 행 사이에 넣을지, 가로로 끈 거리 = 레벨.
// 넣을 수 있는 레벨은 위 행의 하위(위 행 깊이 + 1)부터 아래 행과 같은 레벨까지다. 끄는 노드와 그 하위는 빼고 센다
import type { Node } from '@/domain/types'

export interface RowItem { node: Node; depth: number }

export interface RowDrop {
  /** 선을 그릴 자리: 이 인덱스 행의 위 (rows.length면 마지막 행 아래) */
  at: number
  depth: number
  /** 놓으면 될 상위 (null = 루트 노드) */
  parentId: string | null
  /** 바로 앞 형제 (null = 맨 앞) */
  prevId: string | null
  /** 지금 자리와 같다 */
  noop: boolean
  /** 어떤 이동인지 (화면에서 색·아이콘으로 나눈다) */
  kind: DropKind
}

/** order = 같은 상위 안에서 순서만, in = 다른 노드의 하위로, out = 상위 밖으로 */
export type DropKind = 'order' | 'in' | 'out'

/** 가로로 이만큼(px)을 다 끌어야 한 레벨 바뀐다 */
export const LEVEL_STEP = 24
/** 경계에서 이만큼(px) 더 지나야 레벨이 바뀐다 (경계 근처에서 색이 깜빡이지 않게) */
export const LEVEL_HYST = 6

/**
 * 가로로 끈 거리 → 레벨 변화. 반올림하지 않고 0 쪽으로 버려서 위아래로만 끌 때 손이 조금 밀려도 레벨이 그대로다.
 * prev = 지금 보이는 레벨 변화 (끌기 시작은 0)
 */
export function levelDelta(dx: number, prev: number): number {
  const next = Math.trunc(dx / LEVEL_STEP)
  if (next === prev) return prev
  return Math.trunc((dx + (next > prev ? -LEVEL_HYST : LEVEL_HYST)) / LEVEL_STEP)
}

export function planRowDrop(rows: RowItem[], nodes: Node[], movedId: string, gap: number, wantDepth: number): RowDrop | null {
  const s = rows.findIndex((r) => r.node.id === movedId)
  if (s < 0) return null
  const d = rows[s]!.depth
  let e = s + 1
  while (e < rows.length && rows[e]!.depth > d) e++
  // 자기 하위 사이는 제자리로 본다
  const g = Math.max(0, Math.min(rows.length, gap > s && gap <= e ? s : gap))
  const above = g > 0 ? rows[g - 1] : undefined
  const below = rows[g === s ? e : g]
  const max = above ? above.depth + 1 : 0, min = below ? below.depth : 0
  const depth = Math.max(min, Math.min(max, wantDepth))
  let parentId: string | null = null, prevId: string | null = null
  if (above && depth === above.depth + 1) parentId = above.node.id
  else if (above) {
    let x: Node | undefined = above.node
    for (let k = above.depth; k > depth && x; k--) x = nodes.find((n) => n.id === x!.parentId)
    parentId = x?.parentId ?? null
    prevId = x?.id ?? null
  }
  // 지금 바로 앞 형제: 위로 올라가며 같은 깊이의 행 (더 얕은 행을 만나면 맨 앞)
  let k = s - 1
  while (k >= 0 && rows[k]!.depth > d) k--
  const prevNow = k >= 0 && rows[k]!.depth === d ? rows[k]!.node.id : null
  const sameParent = parentId === (rows[s]!.node.parentId ?? null)
  const noop = sameParent && prevId === prevNow
  // 같은 상위 = 순서만, 다른 상위로 = 더 깊거나 같은 레벨이면 하위로(in), 더 얕으면 밖으로(out)
  const kind: DropKind = sameParent ? 'order' : depth < d ? 'out' : 'in'
  return { at: g, depth, parentId, prevId, noop, kind }
}

/** 놓으면 어디로 가는지: "순서 바꾸기 · NX-103 다음", "NX-101의 하위로 · 맨 앞", "밖으로 · 루트 노드, NX-101 다음" */
export function dropLabel(drop: RowDrop, keyOf: (id: string) => string): string {
  if (drop.noop) return '제자리'
  const pos = drop.prevId ? `${keyOf(drop.prevId)} 다음` : '맨 앞'
  if (drop.kind === 'order') return `순서 바꾸기 · ${pos}`
  const where = drop.parentId ? `${keyOf(drop.parentId)}의 하위` : '루트 노드'
  return drop.kind === 'in' ? `${where}로 · ${pos}` : `밖으로 · ${where}, ${pos}`
}

export type DropAction = { kind: 'after' | 'before' | 'inside'; targetId: string } | null

/**
 * 서버 요청으로 바꾼다 (POST /nodes/:id/move): 앞 형제가 있으면 그 뒤, 없으면 첫 형제 앞,
 * 형제가 하나도 없으면 상위 안으로. firstId = 새 상위의 첫 하위(끄는 노드 제외)
 */
export function dropAction(drop: RowDrop, firstId: string | null): DropAction {
  if (drop.noop) return null
  if (drop.prevId) return { kind: 'after', targetId: drop.prevId }
  if (firstId) return { kind: 'before', targetId: firstId }
  return drop.parentId ? { kind: 'inside', targetId: drop.parentId } : null
}
