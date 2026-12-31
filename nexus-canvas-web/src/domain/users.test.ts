// 퇴사자·지워진 계정 다루기, 마감 임박 고르기
import { describe, expect, it } from 'vitest'
import { userName } from '@/design/userTags'
import { dueSoon } from './dueSoon'
import type { Node, Space, User } from './types'
import { hasNoAssignee, isPickable, isRetired, needsNewAssignee, userById } from './users'

const u = (id: string, active = true): User => ({ id, loginId: id, name: `이${id}`, role: 'user', color: '#000', active })
const users = [u('a'), u('b', false)]

describe('사용자', () => {
  it('목록에 없는 사용자는 "알 수 없는 사용자"로 돌려준다 (undefined 아님)', () => {
    const x = userById(users, 'gone')
    expect(x).toMatchObject({ id: 'gone', name: '알 수 없는 사용자', unknown: true })
    expect(isRetired(x)).toBe(false)
  })

  it('퇴사자는 이름 뒤에 (퇴사)를 붙이고 고르는 목록에서 뺀다', () => {
    expect(userName(userById(users, 'b'))).toBe('이b (퇴사)')
    expect(userName(userById(users, 'gone'))).toBe('알 수 없는 사용자')
    expect(users.filter(isPickable).map((x) => x.id)).toEqual(['a'])
  })

  it('담당자가 퇴사했거나 없으면 다시 정해야 한다. 사용자 목록이 아직 없으면 표시하지 않는다', () => {
    expect([needsNewAssignee(users, 'a'), needsNewAssignee(users, 'b'), needsNewAssignee(users, 'gone')]).toEqual([false, true, true])
    expect(needsNewAssignee([], 'gone')).toBe(false)
  })

  it('담당자를 안 정한 노드도, 퇴사자·지워진 계정이 담당인 노드도 "담당자 없음"으로 본다', () => {
    expect(needsNewAssignee(users, null)).toBe(false)
    expect([hasNoAssignee(users, null), hasNoAssignee(users, 'a'), hasNoAssignee(users, 'b'), hasNoAssignee(users, 'gone')]).toEqual([true, false, true, true])
    expect(hasNoAssignee([], null)).toBe(true)
  })
})

describe('마감 임박', () => {
  const space: Space = { id: 's', key: 'NX', name: '', desc: '', members: [], pinned: false, stages: [{ id: 'todo', name: '할 일' }, { id: 'done', name: '완료', done: true }] }
  const n = (key: string, due: string | null, extra: Partial<Node> = {}): Node =>
    ({ id: key, key, number: 1, spaceId: 's', title: key, desc: '', parentId: null, rank: 'i', stageId: 'todo', assigneeId: 'me', priority: 'mid', start: null, due, ...extra })
  it('내 담당이고 3일 안(지난 것 포함), 완료·남의 것·보관 스페이스는 뺀다. 마감이 이른 순', () => {
    const nodes = [n('A', '2025-03-17'), n('B', '2025-03-10'), n('C', '2025-03-18'), n('D', '2025-03-12', { stageId: 'done' }), n('E', '2025-03-12', { assigneeId: 'x' }), n('F', null)]
    expect(dueSoon(nodes, [space], 'me', new Date(2025, 2, 14)).map((x) => x.key)).toEqual(['B', 'A'])
    expect(dueSoon(nodes, [{ ...space, archived: true }], 'me', new Date(2025, 2, 14))).toEqual([])
  })
})
