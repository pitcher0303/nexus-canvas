// 서버가 STOMP로 알려 주는 일을 캐시에 반영하는 규칙
import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { qk } from './api'
import { applyEvent, type RealtimeEvent } from './realtime'
import type { Channel, Message, Node, Notification } from './types'

const dto = (id: string, extra = {}) => ({ id, channelId: 'c1', userId: 'u2', kind: 'USER' as const, systemType: null, at: '2025-03-14T00:00:00Z', text: id, files: [], replyTo: null, replyToDeleted: false, fromThreadNodeId: null, sharedFrom: null, sharedFromDeleted: false, linkedNodeIds: [], readBy: 0, deleted: false, ...extra })
const msg = (id: string): Message => ({ id, channelId: 'c1', userId: 'u2', at: '2025-03-14T00:00:00Z', text: id, files: [], replyTo: null, readBy: 0 })
const ch: Channel = { id: 'c1', type: 'channel', spaceId: 's1', name: 'nx', members: ['u1'], unread: 0, muted: false, hidden: false }
const node = (id: string): Node => ({ id, key: id, number: 1, spaceId: 's1', title: id, desc: '', parentId: null, rank: 'i', stageId: 'g', assigneeId: 'u1', priority: 'mid', start: null, due: null })
const setup = () => { const qc = new QueryClient(); qc.setQueryData(qk.messages('c1'), [msg('m1')]); qc.setQueryData(qk.channels, [ch]); return qc }

describe('applyEvent', () => {
  it('message.created: 열어 본 방에 붙이고 안 읽은 수를 바꾼다. 같은 ID는 겹치지 않는다', () => {
    const qc = setup()
    const e: RealtimeEvent = { type: 'message.created', payload: { message: dto('m2'), unread: 3 } }
    applyEvent(qc, e); applyEvent(qc, e)
    expect(qc.getQueryData<Message[]>(qk.messages('c1'))!.map((m) => m.id)).toEqual(['m1', 'm2'])
    expect(qc.getQueryData<Channel[]>(qk.channels)![0]!.unread).toBe(3)
  })

  it('message.created: 열어 보지 않은 방의 메시지는 캐시에 만들지 않는다', () => {
    const qc = setup()
    applyEvent(qc, { type: 'message.created', payload: { message: dto('m9', { channelId: 'c2' }), unread: 1 } })
    expect(qc.getQueryData(qk.messages('c2'))).toBeUndefined()
  })

  it('message.deleted: "삭제된 메시지"로 바꾼다', () => {
    const qc = setup()
    applyEvent(qc, { type: 'message.deleted', payload: { messageId: 'm1', channelId: 'c1' } })
    expect(qc.getQueryData<Message[]>(qk.messages('c1'))![0]).toMatchObject({ deleted: true, text: '' })
  })

  it('channel.removed: 목록과 그 방의 메시지 캐시를 지운다', () => {
    const qc = setup()
    applyEvent(qc, { type: 'channel.removed', payload: { channelId: 'c1' } })
    expect(qc.getQueryData<Channel[]>(qk.channels)).toEqual([])
    expect(qc.getQueryData(qk.messages('c1'))).toBeUndefined()
  })

  it('node.changed: 바뀐 노드는 합치고 삭제된 노드(deleted)는 목록에서 뺀다', () => {
    const qc = new QueryClient()
    qc.setQueryData(qk.nodes('s1'), [node('n1'), node('n2')])
    const d = (id: string, deleted: boolean) => ({ id, spaceId: 's1', key: id, number: 1, parentId: null, rank: 'i', title: `${id}!`, desc: '', stageId: 'g', assigneeId: 'u1', priority: 'MID' as const, start: null, due: null, deleted })
    applyEvent(qc, { type: 'node.changed', payload: { spaceId: 's1', actorId: 'u2', nodes: [d('n1', false), d('n2', true)] } })
    expect(qc.getQueryData<Node[]>(qk.nodes('s1'))!.map((n) => [n.id, n.title])).toEqual([['n1', 'n1!']])
  })

  it('notification.created: 알림함 맨 앞에 넣고 새 알림을 알린다. 같은 알림은 겹치지 않는다', () => {
    const qc = new QueryClient()
    qc.setQueryData(qk.notifications, [])
    const seen: boolean[] = []
    const e: RealtimeEvent = { type: 'notification.created', payload: { signal: true, notification: { id: 'n1', type: 'MENTION', text: '멘션', at: '2025-03-14T00:00:00Z', read: false, target: { kind: 'ROOM', id: 'c1' } } } }
    applyEvent(qc, e, { onNotice: (n, signal) => seen.push(signal && n.type === 'mention') })
    applyEvent(qc, e)
    expect(qc.getQueryData<Notification[]>(qk.notifications)).toHaveLength(1)
    expect(qc.getQueryData<Notification[]>(qk.notifications)![0]!.target).toEqual({ kind: 'room', id: 'c1' })
    expect(seen).toEqual([true])
  })
})
