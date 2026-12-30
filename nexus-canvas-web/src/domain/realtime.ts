// 실시간: 서버가 STOMP /user/queue/events 하나로 알려 주는 일을 캐시에 반영한다. 쓰기는 지금처럼 REST로 하고 알려 주기만 한다.
// 서버 문서: docs/nexus-canvas-server/backend-api.md 4-5. 이 파일은 연결을 모른다 (app/useRealtime.ts가 받아서 넘긴다)
import type { QueryClient } from '@tanstack/react-query'
import { qk } from './api'
import { patchNodes } from './cache'
import type { Channel, Message, Node, Notification } from './types'
import { fromChannel, fromMessage, fromNode, fromNotification, type ChannelDto, type MessageDto, type NodeDto, type NotificationCreatedDto } from './wire'

export type RealtimeEvent =
  | { type: 'message.created'; payload: { message: MessageDto; unread: number } }
  | { type: 'message.deleted'; payload: { messageId: string; channelId: string } }
  | { type: 'message.linked'; payload: { messageId: string; channelId: string; linkedNodeIds: string[] } }
  | { type: 'channel.updated'; payload: ChannelDto }
  | { type: 'channel.removed'; payload: { channelId: string } }
  | { type: 'node.changed'; payload: { spaceId: string; actorId: string | null; nodes: NodeDto[] } }
  | { type: 'node.presence'; payload: { spaceId: string; nodeId: string; userId: string; mode: 'MOVE' | 'EDIT'; active: boolean } }
  | { type: 'notification.created'; payload: NotificationCreatedDto }

/** 화면 쪽에서 해 줄 일 (캐시가 아닌 것). 도메인은 화면을 모른다 */
export interface RealtimeHooks {
  onPresence?: (p: Extract<RealtimeEvent, { type: 'node.presence' }>['payload']) => void
  /** 새 알림. signal이 true면 카드·브라우저 알림을 띄워도 된다 */
  onNotice?: (n: Notification, signal: boolean) => void
}

const mapMessages = (qc: QueryClient, channelId: string, fn: (m: Message) => Message) =>
  qc.setQueryData<Message[]>(qk.messages(channelId), (old) => old?.map(fn))

/** 알림 하나를 캐시에 반영한다. 받아 둔(열어 본) 것만 고치고, 없는 것은 열 때 서버에서 읽는다 */
export function applyEvent(qc: QueryClient, e: RealtimeEvent, hooks: RealtimeHooks = {}) {
  switch (e.type) {
    case 'message.created': {
      const m = fromMessage(e.payload.message)
      // 내 탭에서 보낸 것은 REST 응답으로 이미 넣었으니 메시지 ID로 겹치지 않게 한다
      qc.setQueryData<Message[]>(qk.messages(m.channelId), (old) => (old && !old.some((x) => x.id === m.id) ? [...old, m] : old))
      const known = qc.getQueryData<Channel[]>(qk.channels)?.some((c) => c.id === m.channelId)
      if (!known) void qc.invalidateQueries({ queryKey: qk.channels })
      else qc.setQueryData<Channel[]>(qk.channels, (old) => old?.map((c) => (c.id === m.channelId ? { ...c, unread: e.payload.unread } : c)))
      return
    }
    case 'message.deleted':
      return void mapMessages(qc, e.payload.channelId, (m) => (m.id === e.payload.messageId ? { ...m, text: '', files: [], deleted: true } : m))
    case 'message.linked':
      mapMessages(qc, e.payload.channelId, (m) => (m.id === e.payload.messageId ? { ...m, linkedNodeIds: e.payload.linkedNodeIds } : m))
      return void qc.invalidateQueries({ queryKey: ['nodes'] })   // 노드 활동(연결된 대화) 다시 읽기
    case 'channel.updated': {
      const c = fromChannel(e.payload)
      return void qc.setQueryData<Channel[]>(qk.channels, (old) => (old ? (old.some((x) => x.id === c.id) ? old.map((x) => (x.id === c.id ? c : x)) : [...old, c]) : old))
    }
    case 'channel.removed':
      qc.setQueryData<Channel[]>(qk.channels, (old) => old?.filter((c) => c.id !== e.payload.channelId))
      return void qc.removeQueries({ queryKey: qk.messages(e.payload.channelId) })
    case 'node.changed': {
      const nodes = e.payload.nodes.map(fromNode), gone = new Set(nodes.filter((n: Node) => n.deleted).map((n) => n.id))
      if (gone.size) qc.setQueryData<Node[]>(qk.nodes(e.payload.spaceId), (old) => old?.filter((n) => !gone.has(n.id)))
      return patchNodes(qc, nodes.filter((n) => !gone.has(n.id)))
    }
    case 'node.presence':
      return hooks.onPresence?.(e.payload)
    case 'notification.created': {
      const n = fromNotification(e.payload.notification)
      // 알림함을 열어 본 적이 없으면 캐시가 없다. 그때는 열 때 서버에서 읽는다
      qc.setQueryData<Notification[]>(qk.notifications, (old) => (old && !old.some((x) => x.id === n.id) ? [n, ...old] : old))
      return hooks.onNotice?.(n, e.payload.signal)
    }
  }
}
