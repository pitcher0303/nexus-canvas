// 채팅 쓰기 동작 (보내기 · 스레드 찾기/만들기 · 읽음 · 스레드 종료). 화면은 이 훅만 쓴다
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/design/toast'
import { qk, send, useMe } from './api'
import type { Channel, Message, Notification } from './types'

export function useChatActions() {
  const qc = useQueryClient()
  const me = useMe().data
  const setChannel = (ch: Channel) => qc.setQueryData<Channel[]>(qk.channels, (old) =>
    old ? (old.some((c) => c.id === ch.id) ? old.map((c) => (c.id === ch.id ? ch : c)) : [...old, ch]) : old)

  return {
    /** 보내기: 먼저 목록에 붙이고(낙관적) 서버 응답으로 바꾼다 */
    async sendMessage(channelId: string, text: string, opts: { replyTo?: string | null; alsoTo?: string | null } = {}) {
      const tmp: Message = { id: `tmp-${Date.now()}`, channelId, userId: me?.id ?? '', at: new Date().toISOString(), text, files: [], replyTo: opts.replyTo ?? null, readBy: 0 }
      qc.setQueryData<Message[]>(qk.messages(channelId), (old) => [...(old ?? []), tmp])
      try {
        const msg = await send<Message>('POST', `/channels/${channelId}/messages`, { text, ...opts })
        qc.setQueryData<Message[]>(qk.messages(channelId), (old) => (old ?? []).map((m) => (m.id === tmp.id ? msg : m)))
        if (opts.alsoTo) void qc.invalidateQueries({ queryKey: qk.messages(opts.alsoTo) })
        return msg
      } catch {
        qc.setQueryData<Message[]>(qk.messages(channelId), (old) => (old ?? []).filter((m) => m.id !== tmp.id))
        toast('메시지를 보내지 못했어요', { kind: 'warn' })
        return undefined
      }
    },
    /** 노드 스레드 채널 (없으면 서버가 만든다) */
    async ensureThread(nodeId: string) {
      const cached = qc.getQueryData<Channel[]>(qk.channels)?.find((c) => c.type === 'thread' && c.nodeId === nodeId)
      if (cached) return cached
      const ch = await send<Channel>('POST', `/threads/${nodeId}`)
      setChannel(ch)
      return ch
    },
    async markRead(channelId: string) {
      const ch = qc.getQueryData<Channel[]>(qk.channels)?.find((c) => c.id === channelId)
      if (!ch?.unread) return
      setChannel({ ...ch, unread: 0 })
      await send('POST', `/channels/${channelId}/read`).catch(() => undefined)
    },
    async setThreadClosed(channelId: string, closed: boolean) {
      const ch = await send<Channel>('POST', `/channels/${channelId}/closed`, { closed })
      setChannel(ch)
      void qc.invalidateQueries({ queryKey: qk.messages(channelId) })
    },
    async readNotification(id: string | 'all') {
      const list = await send<Notification[]>('POST', `/notifications/${id}/read`)
      qc.setQueryData(qk.notifications, list)
    },
  }
}
