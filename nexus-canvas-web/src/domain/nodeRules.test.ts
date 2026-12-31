import { describe, expect, it } from 'vitest'
import { ancestorsOf, createNode, merge, moveInto, moveNode, progressOf, reopenStageId, setPeriod, setStage, sprintOf, wrapInParent } from './nodeRules'
import { rankFromOrder } from './rankKey'
import type { Node, Space } from './types'

const space: Space = {
  id: 'p1', key: 'NX', name: '테스트', desc: '', members: [], pinned: false,
  stages: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'done', name: '완료', done: true }],
}
const n = (id: string, parentId: string | null, stageId: string, order: number, start: string | null = null, due: string | null = null): Node =>
  ({ id, key: id, number: Number(id.split('-')[1]), spaceId: 'p1', title: id, desc: '', parentId, rank: rankFromOrder(order), stageId, assigneeId: 'u1', priority: 'mid', start, due })

// A(완료) ─ B(완료) ─ C(완료), A ─ D(완료)
const tree = () => [n('NX-1', null, 'done', 0, '2025-03-01', '2025-03-20'), n('NX-2', 'NX-1', 'done', 0, '2025-03-03', '2025-03-10'),
  n('NX-3', 'NX-2', 'done', 0), n('NX-4', 'NX-1', 'done', 1)]
const ids = (ns: Node[]) => ns.map((x) => x.id).sort()

describe('재오픈 규칙', () => {
  it('손자가 다시 열리면 완료된 상위 체인이 모두 다시 열린다', () => {
    const r = setStage(tree(), space, 'NX-3', 'todo')
    expect(ids(r.reopened)).toEqual(['NX-1', 'NX-2'])
    expect(r.reopened.every((x) => x.stageId === reopenStageId(space))).toBe(true)
    expect(reopenStageId(space)).toBe('doing')
  })

  it('완료로 바꾸면 상위를 건드리지 않는다', () => {
    const nodes = tree().map((x) => (x.id === 'NX-3' ? { ...x, stageId: 'doing' } : x))
    expect(setStage(nodes, space, 'NX-3', 'done').reopened).toEqual([])
  })

  it('완료된 노드 아래에 하위를 추가하면 상위 체인이 다시 열린다', () => {
    const r = createNode(tree(), space, { spaceId: 'p1', title: '새 일', assigneeId: 'u1', parentId: 'NX-2' })
    expect(r.created.id).toBe('NX-5')
    expect(ids(r.reopened)).toEqual(['NX-1', 'NX-2'])
  })

  it('열린 노드를 완료된 상위 아래로 옮기면 그 상위가 다시 열린다', () => {
    const nodes = [...tree(), n('NX-9', null, 'doing', 1)]
    const r = moveNode(nodes, space, 'NX-9', 'NX-4', true)!
    expect(ids(r.reopened)).toEqual(['NX-1'])
    const moved = r.updated.find((x) => x.id === 'NX-9')!
    expect(moved.parentId).toBe('NX-1')
    expect(moved.rank > nodes.find((x) => x.id === 'NX-4')!.rank).toBe(true)   // NX-4 뒤
    expect(ids(r.updated)).toEqual(['NX-1', 'NX-9'])   // 옮긴 노드 하나와 다시 열린 상위만 바뀐다 (형제 순서는 다시 쓰지 않는다)
  })

  it('자기 하위로는 옮길 수 없다', () => {
    expect(moveNode(tree(), space, 'NX-1', 'NX-3', false)).toBeNull()
  })
})

describe('상위 아래로 넣기 (moveInto)', () => {
  it('대상의 마지막 하위로 들어가고 열린 노드면 완료된 상위가 다시 열린다', () => {
    const nodes = [...tree(), n('NX-9', null, 'doing', 1)]
    const r = moveInto(nodes, space, 'NX-9', 'NX-4')!
    const moved = r.updated.find((x) => x.id === 'NX-9')!
    expect(moved.parentId).toBe('NX-4')
    expect(ids(r.reopened).sort()).toEqual(['NX-1', 'NX-4'])
  })

  it('이미 하위가 있는 상위에 넣으면 맨 뒤에 놓인다', () => {
    const nodes = [...tree(), n('NX-9', null, 'done', 1)]
    const r = moveInto(nodes, space, 'NX-9', 'NX-1')!
    const moved = r.updated.find((x) => x.id === 'NX-9')!
    expect(moved.parentId).toBe('NX-1')
    expect(nodes.filter((x) => x.parentId === 'NX-1').every((x) => x.rank < moved.rank)).toBe(true)
    expect(r.reopened).toEqual([])
  })

  it('자기 자신이나 자기 하위 안으로는 넣을 수 없다', () => {
    expect(moveInto(tree(), space, 'NX-1', 'NX-1')).toBeNull()
    expect(moveInto(tree(), space, 'NX-1', 'NX-3')).toBeNull()
  })
})

describe('진행률', () => {
  it('손자까지 포함한 하위 중 완료 비율, 하위가 없으면 null', () => {
    const nodes = tree().map((x) => (x.id === 'NX-3' ? { ...x, stageId: 'todo' } : x))
    expect(progressOf(nodes, space, 'NX-1')).toBeCloseTo(2 / 3)
    expect(progressOf(nodes, space, 'NX-3')).toBeNull()
  })
})

describe('기간', () => {
  it('시작 > 마감이면 마감을 시작으로 맞춘다', () => {
    expect(setPeriod(tree(), 'NX-4', '2025-03-10', '2025-03-05')[0]).toMatchObject({ start: '2025-03-10', due: '2025-03-10' })
  })

  it('하위 함께 이동이면 시작일이 움직인 날 수만큼 하위도 옮긴다', () => {
    const r = setPeriod(tree(), 'NX-1', '2025-03-04', '2025-03-23', true)
    expect(r.find((x) => x.id === 'NX-2')).toMatchObject({ start: '2025-03-06', due: '2025-03-13' })
    expect(r.find((x) => x.id === 'NX-3')).toMatchObject({ start: null, due: null })
  })

  it('새 노드는 기간이 없으면 기준 노드의 기간을 물려받는다', () => {
    const r = createNode(tree(), space, { spaceId: 'p1', title: '형제', assigneeId: 'u1', parentId: 'NX-1', near: { id: 'NX-2', after: false } })
    expect(r.created).toMatchObject({ start: '2025-03-03', due: '2025-03-10' })
    expect(r.created.rank < tree().find((x) => x.id === 'NX-2')!.rank).toBe(true)   // NX-2 앞
    expect(r.updated.find((x) => x.id === 'NX-2')).toBeUndefined()   // 형제는 그대로
  })
})

describe('스프린트 · 묶기', () => {
  it('시작일이 속한 스프린트, 시작일이 없으면 null', () => {
    const sprints = [{ id: 's1', spaceId: 'p1', name: 'S1', start: '2025-03-01', end: '2025-03-14' }]
    expect(sprintOf(sprints, { spaceId: 'p1', start: '2025-03-14' })?.id).toBe('s1')
    expect(sprintOf(sprints, { spaceId: 'p1', start: '2025-03-15' })).toBeNull()
    expect(sprintOf(sprints, { spaceId: 'p1', start: null })).toBeNull()
  })

  it('새 상위로 묶으면 원래 자리에 새 노드가 생기고 원래 노드는 그 아래로 간다', () => {
    const r = wrapInParent(tree(), space, 'NX-2', { title: '묶음', assigneeId: 'u1' })!
    const all = merge(tree(), r.updated)
    expect(all.find((x) => x.id === 'NX-2')?.parentId).toBe(r.created.id)
    expect(r.created).toMatchObject({ parentId: 'NX-1', start: '2025-03-03' })
    expect(ancestorsOf(all, 'NX-3').map((x) => x.id)).toEqual(['NX-1', r.created.id, 'NX-2'])
  })
})
