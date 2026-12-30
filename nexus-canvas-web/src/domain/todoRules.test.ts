import { describe, expect, it } from 'vitest'
import { addTodo, moveTodo, nodeIdsInText, overdueToToday } from './todoRules'
import type { Focus } from './types'

const t = (id: string, title: string, date: string, extra: Partial<Focus> = {}): Focus =>
  ({ id, ownerId: 'u1', title, date, end: null, done: false, nodeIds: [], ...extra })

describe('Todo 중복', () => {
  it('같은 날 같은 제목의 미완료 Todo는 새로 만들지 않고 연결 노드만 합친다', () => {
    const focuses = [t('t1', '리뷰', '2025-03-14', { nodeIds: ['NX-1'] })]
    const r = addTodo(focuses, 'u1', { title: ' 리뷰 ', date: '2025-03-14', nodeIds: ['NX-2', 'NX-1'] }, 't2')
    expect(r.duplicated).toBe(true)
    expect(r.todo).toMatchObject({ id: 't1', nodeIds: ['NX-1', 'NX-2'] })
  })

  it('완료된 Todo나 다른 날이면 새로 만든다', () => {
    const focuses = [t('t1', '리뷰', '2025-03-14', { done: true })]
    expect(addTodo(focuses, 'u1', { title: '리뷰', date: '2025-03-14' }, 't2').duplicated).toBe(false)
    expect(addTodo(focuses, 'u1', { title: '리뷰', date: '2025-03-15' }, 't3').duplicated).toBe(false)
  })

  it('제목의 #노드ID를 연결로 넣고, 종료일이 시작일 이하면 하루짜리', () => {
    const r = addTodo([], 'u1', { title: '#NX-12 확인, 메일 a#NX-1', date: '2025-03-14', end: '2025-03-14' }, 't1')
    expect(r.todo).toMatchObject({ nodeIds: ['NX-12'], end: null })
    expect(nodeIdsInText('#POR-3 과 #NX-1')).toEqual(['POR-3', 'NX-1'])
  })
})

describe('Todo 날짜', () => {
  it('기간 Todo는 길이를 유지하며 옮긴다', () => {
    expect(moveTodo(t('t1', 'a', '2025-03-10', { end: '2025-03-12' }), '2025-03-20')).toMatchObject({ date: '2025-03-20', end: '2025-03-22' })
  })

  it('밀린 Todo만 오늘로 옮긴다 (기간이 오늘까지 걸치면 밀린 것이 아님)', () => {
    const focuses = [t('a', 'a', '2025-03-10'), t('b', 'b', '2025-03-12', { end: '2025-03-14' }), t('c', 'c', '2025-03-11', { done: true }),
      t('d', 'd', '2025-03-08', { end: '2025-03-09' })]
    const r = overdueToToday(focuses, '2025-03-14')
    expect(r.map((x) => x.id)).toEqual(['a', 'd'])
    expect(r[1]).toMatchObject({ date: '2025-03-14', end: '2025-03-15' })
  })
})
