import { describe, expect, it } from 'vitest'
import { isSystemMessage } from './messages'
import { fromMessage, toMessageDto, type MessageDto } from './wire'

const dto = (extra: Partial<MessageDto>): MessageDto => ({
  id: 'm1', channelId: 'c1', userId: 'u1', kind: 'USER', systemType: null, at: '2025-03-10T09:00:00Z', text: '안녕', files: [],
  replyTo: null, replyToDeleted: false, fromThreadNodeId: null, sharedFrom: null, sharedFromDeleted: false, linkedNodeIds: [], readBy: 0, deleted: false,
  ...extra,
})

describe('시스템 메시지', () => {
  it('작성자가 있어도 kind가 SYSTEM이면 시스템 메시지다 (행동한 사람이 작성자로 남는다)', () => {
    const m = fromMessage(dto({ kind: 'SYSTEM', systemType: 'NODE_CREATED', text: '김일님이 메시지로 노드를 만들었습니다' }))
    expect(isSystemMessage(m)).toBe(true)
    expect(m).toMatchObject({ userId: 'u1', systemType: 'node_created' })
    expect(toMessageDto(m)).toMatchObject({ kind: 'SYSTEM', systemType: 'NODE_CREATED', userId: 'u1' })
  })

  it('사람이 쓴 글은 시스템 메시지가 아니고, 작성자 없는 예전 시스템 메시지도 kind로 가린다', () => {
    expect(isSystemMessage(fromMessage(dto({})))).toBe(false)
    const old = fromMessage(dto({ userId: null, kind: 'SYSTEM', text: '김일님이 들어왔습니다' }))
    expect([isSystemMessage(old), old.userId]).toEqual([true, 'system'])
  })
})
