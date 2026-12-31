import { describe, expect, it } from 'vitest'
import type { Node } from '@/domain/types'
import { dropAction, dropLabel, levelDelta, planRowDrop, type RowItem } from './rowDrop'

const n = (id: string, parentId: string | null = null): Node =>
  ({ id, key: id, number: 1, spaceId: 's', title: id, desc: '', parentId, rank: 'i', stageId: 'todo', assigneeId: null, priority: 'mid', start: null, due: null })
// A
//   A1
//   A2
// B
//   B1
// C
const nodes = [n('A'), n('A1', 'A'), n('A2', 'A'), n('B'), n('B1', 'B'), n('C')]
const depth: Record<string, number> = { A: 0, A1: 1, A2: 1, B: 0, B1: 1, C: 0 }
const rows: RowItem[] = nodes.map((node) => ({ node, depth: depth[node.id]! }))
const plan = (moved: string, gap: number, want: number) => planRowDrop(rows, nodes, moved, gap, want)!

describe('가로로 끈 거리 → 레벨', () => {
  it('한 단계(24px)를 다 끌어야 바뀌고, 위아래로 끌다 조금 밀린 것은 무시한다', () => {
    expect([levelDelta(0, 0), levelDelta(20, 0), levelDelta(-20, 0)]).toEqual([0, 0, 0])
    expect(levelDelta(26, 0)).toBe(0)    // 경계(24) + 6px 전에는 그대로
    expect(levelDelta(31, 0)).toBe(1)
    expect(levelDelta(-31, 0)).toBe(-1)
  })

  it('경계 근처에서 되돌아와도 바로 바뀌지 않는다', () => {
    expect(levelDelta(22, 1)).toBe(1)    // 24 아래로 왔지만 6px 더 와야 0
    expect(levelDelta(17, 1)).toBe(0)
  })
})

describe('간트 행 끌기 놓을 자리', () => {
  it('레벨은 위 행의 하위부터 아래 행 레벨까지로 맞춘다', () => {
    // C를 A2와 B 사이에: 레벨 0~2 → 하위(A2의 하위), A의 하위(A2 다음), 루트(A 다음)
    expect(plan('C', 3, 9)).toMatchObject({ depth: 2, parentId: 'A2', prevId: null })
    expect(plan('C', 3, 1)).toMatchObject({ depth: 1, parentId: 'A', prevId: 'A2' })
    expect(plan('C', 3, -5)).toMatchObject({ depth: 0, parentId: null, prevId: 'A' })
    // 맨 위에는 루트 맨 앞만
    expect(plan('C', 0, 3)).toMatchObject({ depth: 0, parentId: null, prevId: null })
  })

  it('자기 하위 사이는 제자리로 보고, 좌우로만 끌면 레벨만 바꾼다', () => {
    expect(plan('B', 5, 0)).toMatchObject({ at: 3, noop: true })
    expect(plan('B', 4, 1)).toMatchObject({ at: 3, parentId: 'A', prevId: 'A2', noop: false })
    expect(plan('A2', 2, 0)).toMatchObject({ parentId: null, prevId: 'A' })
  })

  it('같은 상위면 순서, 다른 노드 아래로 가면 하위로, 상위 밖으로 나오면 밖으로', () => {
    expect(plan('C', 0, 0).kind).toBe('order')
    expect(plan('C', 3, 1).kind).toBe('in')
    expect(plan('B1', 2, 1).kind).toBe('in')   // 같은 레벨이지만 상위가 B → A
    expect(plan('A2', 2, 0).kind).toBe('out')
  })

  it('문장과 서버 요청', () => {
    const key = (id: string) => `NX-${id}`
    expect(dropLabel(plan('C', 3, 1), key)).toBe('NX-A의 하위로 · NX-A2 다음')
    expect(dropLabel(plan('C', 0, 0), key)).toBe('순서 바꾸기 · 맨 앞')
    expect(dropLabel(plan('A2', 2, 0), key)).toBe('밖으로 · 루트 노드, NX-A 다음')
    expect(dropLabel(plan('B', 3, 0), key)).toBe('제자리')
    expect(dropAction(plan('C', 3, 1), 'A1')).toEqual({ kind: 'after', targetId: 'A2' })
    expect(dropAction(plan('C', 0, 0), 'A')).toEqual({ kind: 'before', targetId: 'A' })
    expect(dropAction(plan('C', 3, 2), null)).toEqual({ kind: 'inside', targetId: 'A2' })
  })
})
