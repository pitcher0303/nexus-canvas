import { describe, expect, it } from 'vitest'
import type { Node } from '@/domain/types'
import { activeCount, emptyFilter, matches } from './kanbanFilter'

const n = (id: string, extra: Partial<Node> = {}): Node =>
  ({ id, key: id, number: Number(id.split('-')[1]), spaceId: 'p1', title: id, desc: '', parentId: null, rank: 'i', stageId: 'todo', assigneeId: 'u1', priority: 'mid', start: null, due: null, ...extra })
const nodes = [n('NX-1', { title: '로그인' }), n('NX-2', { parentId: 'NX-1', due: '2025-03-10', priority: 'high', assigneeId: 'u2', start: '2025-03-05' }), n('NX-3', { due: '2025-03-18' })]
const sprints = [{ id: 's1', spaceId: 'p1', name: 'S1', start: '2025-03-01', end: '2025-03-14' }]
const ctx = { nodes, sprints, today: new Date(2025, 2, 14) }
const ids = (f: ReturnType<typeof emptyFilter>) => nodes.filter((x) => matches(x, f, ctx)).map((x) => x.id)

describe('칸반 필터', () => {
  it('검색·담당자·우선순위', () => {
    expect(ids({ ...emptyFilter(), q: '로그' })).toEqual(['NX-1'])
    expect(ids({ ...emptyFilter(), assignees: ['u2'] })).toEqual(['NX-2'])
    expect(ids({ ...emptyFilter(), priorities: ['high'] })).toEqual(['NX-2'])
  })

  it('마감: 지남 · 7일 이내 · 없음', () => {
    expect(ids({ ...emptyFilter(), due: 'late' })).toEqual(['NX-2'])
    expect(ids({ ...emptyFilter(), due: 'week' })).toEqual(['NX-3'])
    expect(ids({ ...emptyFilter(), due: 'none' })).toEqual(['NX-1'])
  })

  it('스프린트·백로그·루트 노드, 활성 필터 수', () => {
    expect(ids({ ...emptyFilter(), sprint: 's1' })).toEqual(['NX-2'])
    expect(ids({ ...emptyFilter(), sprint: 'backlog' })).toEqual(['NX-1', 'NX-3'])
    expect(ids({ ...emptyFilter(), rootId: 'NX-1' })).toEqual(['NX-1', 'NX-2'])
    expect(activeCount({ ...emptyFilter(), q: 'a', due: 'late', assignees: ['u1'] })).toBe(3)
  })

  it('담당자 없음: 안 정한 노드와 퇴사자가 맡은 노드만', () => {
    const users = [
      { id: 'u1', loginId: 'u1', name: '김일', role: 'user' as const, color: '#000' },
      { id: 'u2', loginId: 'u2', name: '이이', role: 'user' as const, color: '#000', active: false },
    ]
    const list = [...nodes, n('NX-4', { assigneeId: null })]
    const f = { ...emptyFilter(), retired: true }
    expect(list.filter((x) => matches(x, f, { ...ctx, users })).map((x) => x.id)).toEqual(['NX-2', 'NX-4'])
  })
})
