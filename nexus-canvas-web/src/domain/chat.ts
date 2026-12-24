// 채팅 쓰기 동작 (보내기 · 스레드 찾기/만들기 · 읽음 · 스레드 종료). 화면은 이 훅만 쓴다
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/design/toast'
import { qk, refreshNodeFiles, send, useMe } from './api'
import type { Channel, FileRef, Message, Notification } from './types'

export function useChatActions() {
  const qc = useQueryClient()
  const me = useMe().data
  const setChannel = (ch: Channel) => qc.setQueryData<Channel[]>(qk.channels, (old) =>
    old ? (old.some((c) => c.id === ch.id) ? old.map((c) => (c.id === ch.id ? ch : c)) : [...old, ch]) : old)

  return {
    /** 보내기: 먼저 목록에 붙이고(낙관적) 서버 응답으로 바꾼다 */
    /** files = 먼저 올려 둔 파일 (글 없이 파일만 보내도 된다) */
    async sendMessage(channelId: string, text: string, opts: { replyTo?: string | null; alsoTo?: string | null; files?: FileRef[] } = {}) {
      const tmp: Message = { id: `tmp-${Date.now()}`, channelId, userId: me?.id ?? '', at: new Date().toISOString(), text, files: opts.files ?? [], replyTo: opts.replyTo ?? null, readBy: 0 }
      // 진행 중인 조회가 늦게 도착해 방금 넣은 메시지를 덮지 않도록 먼저 멈춘다
      await qc.cancelQueries({ queryKey: qk.messages(channelId) })
      qc.setQueryData<Message[]>(qk.messages(channelId), (old) => [...(old ?? []), tmp])
      try {
        const msg = await send<Message>('POST', `/channels/${channelId}/messages`, { text, ...opts })
        qc.setQueryData<Message[]>(qk.messages(channelId), (old) => (old ?? []).map((m) => (m.id === tmp.id ? msg : m)))
        if (opts.alsoTo) void qc.invalidateQueries({ queryKey: qk.messages(opts.alsoTo) })
        // 파일이 붙은 메시지는 언급한 노드의 첨부 파일에도 보이므로 노드 첨부 수·목록을 다시 받는다
        if (msg.files.length) refreshNodeFiles(qc)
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
      // 진행 중이던 목록 조회(새 스레드가 없는 옛 목록)가 늦게 도착해 덮어쓰지 않게 먼저 멈춘다
      await qc.cancelQueries({ queryKey: qk.channels })
      setChannel(ch)
      return ch
    },
    async markRead(channelId: string) {
      const ch = qc.getQueryData<Channel[]>(qk.channels)?.find((c) => c.id === channelId)
      if (!ch?.unread) return
      await qc.cancelQueries({ queryKey: qk.channels })
      setChannel({ ...ch, unread: 0 })
      await send('POST', `/channels/${channelId}/read`).catch(() => undefined)
    },
    async setThreadClosed(channelId: string, closed: boolean) {
      const ch = await send<Channel>('POST', `/channels/${channelId}/closed`, { closed })
      setChannel(ch)
      void qc.invalidateQueries({ queryKey: qk.messages(channelId) })
    },
    async createRoom(input: { type: 'dm' | 'group' | 'channel'; name?: string; members: string[]; projectId?: string | null }) {
      try { const ch = await send<Channel>('POST', '/channels', input); setChannel(ch); return ch }
      catch { toast('대화방을 만들지 못했어요', { kind: 'warn' }); return undefined }
    },
    async updateRoom(id: string, fields: Partial<Pick<Channel, 'name' | 'muted' | 'hidden'>>) {
      await qc.cancelQueries({ queryKey: qk.channels })
      const old = qc.getQueryData<Channel[]>(qk.channels)?.find((c) => c.id === id)
      if (old) setChannel({ ...old, ...fields })
      try { const ch = await send<Channel>('PATCH', `/channels/${id}`, fields); if (ch.hidden) void qc.invalidateQueries({ queryKey: qk.channels }); else setChannel(ch) }
      catch { if (old) setChannel(old); toast('저장하지 못했어요', { kind: 'warn' }) }
    },
    async setRoomMembers(id: string, members: string[]) {
      try {
        const ch = await send<Channel>('PUT', `/channels/${id}/members`, { members })
        if (me && !ch.members.includes(me.id)) void qc.invalidateQueries({ queryKey: qk.channels }); else setChannel(ch)
        void qc.invalidateQueries({ queryKey: qk.messages(id) })
        return ch
      } catch { toast('멤버를 바꾸지 못했어요', { kind: 'warn' }); return undefined }
    },
    /** 다른 대화방에 공유: 원글은 그대로, 그 방에 "공유한 메시지"가 하나 생긴다 */
    async shareMessage(m: Message, to: string) {
      try {
        const copy = await send<Message>('POST', `/messages/${m.id}/share`, { to })
        void qc.invalidateQueries({ queryKey: qk.messages(to) })
        return copy
      } catch {
        toast('메시지를 공유하지 못했어요', { kind: 'warn' })
        return undefined
      }
    },
    /** 메시지를 기존 노드에 연결 (목록 통째로). 노드 상세 "연결된 대화"에 나온다 */
    async linkMessage(m: Message, nodeIds: string[]) {
      try {
        const ids = await send<string[]>('PUT', `/messages/${m.id}/links`, { nodeIds })
        qc.setQueryData<Message[]>(qk.messages(m.channelId), (old) => (old ?? []).map((x) => (x.id === m.id ? { ...x, linkedNodeIds: ids } : x)))
        void qc.invalidateQueries({ queryKey: ['nodes'] })   // 노드 활동(연결된 대화) 다시 읽기
        return ids
      } catch {
        toast('노드에 연결하지 못했어요', { kind: 'warn' })
        return undefined
      }
    },
    async deleteMessage(channelId: string, messageId: string) {
      qc.setQueryData<Message[]>(qk.messages(channelId), (old) => (old ?? []).filter((m) => m.id !== messageId))
      await send('DELETE', `/messages/${messageId}`).catch(() => { toast('메시지를 지우지 못했어요', { kind: 'warn' }); void qc.invalidateQueries({ queryKey: qk.messages(channelId) }) })
    },
    async readNotification(id: string | 'all') {
      const list = await send<Notification[]>('POST', `/notifications/${id}/read`)
      qc.setQueryData(qk.notifications, list)
    },
  }
}
