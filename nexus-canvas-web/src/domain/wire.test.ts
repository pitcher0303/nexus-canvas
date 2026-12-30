// 서버 응답 모양 ↔ 화면 모델 변환
import { describe, expect, it } from 'vitest'
import { defaultUserColor, fromActivity, fromChanges, fromNode, fromNodeFile, fromSpace, fromUser, toActivityDto, toNodeDto } from './wire'

const nodeDto = { id: 'n-1', spaceId: 's-1', key: 'NX-104', number: 104, parentId: null, rank: 'i', title: '제목', desc: '', stageId: 'g-1', assigneeId: 'u1', priority: 'HIGH' as const, start: null, due: null, deleted: false }

describe('wire', () => {
  it('노드: 서버 enum은 대문자, 화면은 소문자이고 번호(key)와 내부 ID가 다르다', () => {
    const n = fromNode(nodeDto)
    expect(n).toMatchObject({ id: 'n-1', key: 'NX-104', rank: 'i', priority: 'high' })
    expect(toNodeDto(n)).toEqual(nodeDto)
  })

  it('쓰기 응답: created·updated·reopened를 그대로 나눠 받는다', () => {
    const c = fromChanges({ created: [nodeDto], updated: [nodeDto], reopened: [] })
    expect(c.created[0]!.priority).toBe('high')
    expect(c.reopened).toEqual([])
  })

  it('스페이스: 멤버는 사용자 ID 목록으로, 스테이지는 완료·색이 있을 때만 값을 담는다', () => {
    const s = fromSpace({
      id: 's-1', key: 'NX', name: 'N', desc: '', pinned: true, archived: false,
      members: [{ userId: 'u1', role: 'MANAGER' }, { userId: 'u2', role: 'MEMBER' }],
      stages: [{ id: 'a', name: '할 일', done: false, color: null }, { id: 'b', name: '완료', done: true, color: '#c07595' }],
    })
    expect(s.members).toEqual(['u1', 'u2'])
    expect(s.stages).toEqual([{ id: 'a', name: '할 일' }, { id: 'b', name: '완료', done: true, color: '#c07595' }])
  })

  it('사용자: 고른 색이 없으면 ID로 정한 기본색을 쓴다 (같은 사람은 늘 같은 색)', () => {
    const u = fromUser({ id: 'u9', loginId: 'x', name: 'X', role: 'user', color: null })
    expect(u.color).toBe(defaultUserColor('u9'))
    expect(u.tags).toEqual([])
  })

  it('활동: 시스템은 userId가 system, 대화 활동의 how는 화면 글자로', () => {
    const a = fromActivity({ id: 'a1', nodeId: 'n-1', actorId: null, at: '2025-03-14T00:00:00Z', type: 'CHAT', text: 't', messageId: 'm1', channelId: 'c1', how: 'LINK' })
    expect(a).toMatchObject({ userId: 'system', kind: 'chat', how: '연결', messageId: 'm1' })
    expect(toActivityDto(a).how).toBe('LINK')
  })

  it('노드 첨부: 올린 곳 enum과 비어 있는 값(null)을 화면 모델로', () => {
    const f = fromNodeFile({ file: { id: 'f1', name: 'a.png', size: 1, mime: 'image/png', url: '/api/files/f1', thumbUrl: null }, userId: 'u1', at: 't', source: 'CHAT', messageId: null, channelId: 'c1' })
    expect(f).toMatchObject({ source: 'chat', channelId: 'c1' })
    expect(f.file.thumbUrl).toBeUndefined()
    expect('messageId' in f).toBe(false)
  })
})
