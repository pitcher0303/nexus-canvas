// 채팅 쓰기 동작 (보내기 · 스레드 찾기/만들기 · 읽음 · 스레드 종료). 화면은 이 훅만 쓴다
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/design/toast'
import { errorText, fetchMessagePage, qk, refreshNodeFiles, send, useMe } from './api'
import type { Channel, FileRef, Message } from './types'
import { fromChannel, fromMessage, fromNotification, type ChannelDto, type MessageDto, type NotificationDto, type OpenedDto } from './wire'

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
        const body = { text, replyTo: opts.replyTo ?? null, alsoTo: opts.alsoTo ?? null, fileIds: (opts.files ?? []).map((f) => f.id) }
        const msg = fromMessage(await send<MessageDto>('POST', `/channels/${channelId}/messages`, body))
        // 실시간(STOMP)으로 먼저 도착한 같은 메시지가 있으면 겹치지 않게 임시 글만 바꾼다
        qc.setQueryData<Message[]>(qk.messages(channelId), (old) => {
          const rest = (old ?? []).filter((m) => m.id !== msg.id)
          return rest.map((m) => (m.id === tmp.id ? msg : m))
        })
        if (opts.alsoTo) void qc.invalidateQueries({ queryKey: qk.messages(opts.alsoTo) })
        // 파일이 붙은 메시지는 언급한 노드의 첨부 파일에도 보이므로 노드 첨부 수·목록을 다시 받는다
        if (msg.files.length) refreshNodeFiles(qc)
        return msg
      } catch (e) {
        qc.setQueryData<Message[]>(qk.messages(channelId), (old) => (old ?? []).filter((m) => m.id !== tmp.id))
        toast(errorText(e, '메시지를 보내지 못했어요'), { kind: 'warn' })
        return undefined
      }
    },
    /** 더 오래된 메시지를 앞에 붙인다 (맨 위로 올렸을 때). 붙인 개수를 돌려준다 */
    async loadOlder(channelId: string) {
      const first = qc.getQueryData<Message[]>(qk.messages(channelId))?.find((m) => !m.id.startsWith('tmp-'))
      if (!first) return 0
      const page = await fetchMessagePage(channelId, first.id)
      qc.setQueryData<Message[]>(qk.messages(channelId), (old) => {
        const have = new Set((old ?? []).map((m) => m.id))
        return [...page.messages.filter((m) => !have.has(m.id)), ...(old ?? [])]
      })
      qc.setQueryData(qk.hasOlder(channelId), page.hasNext)
      return page.messages.length
    },
    /** 노드 스레드 채널 (없으면 서버가 만든다) */
    async ensureThread(nodeId: string) {
      const cached = qc.getQueryData<Channel[]>(qk.channels)?.find((c) => c.type === 'thread' && c.nodeId === nodeId)
      if (cached) return cached
      const ch = fromChannel((await send<OpenedDto>('POST', `/threads/${nodeId}`)).channel)
      // 진행 중이던 목록 조회(새 스레드가 없는 옛 목록)가 늦게 도착해 덮어쓰지 않게 먼저 멈춘다.
      // exact: 메시지 키(['channels', id, 'messages'])도 'channels'로 시작해서, 빼면 열던 방의 메시지 조회까지 멈춘다
      await qc.cancelQueries({ queryKey: qk.channels, exact: true })
      setChannel(ch)
      return ch
    },
    async markRead(channelId: string) {
      const ch = qc.getQueryData<Channel[]>(qk.channels)?.find((c) => c.id === channelId)
      if (!ch?.unread) return
      await qc.cancelQueries({ queryKey: qk.channels, exact: true })
      setChannel({ ...ch, unread: 0 })
      await send('POST', `/channels/${channelId}/read`).catch(() => undefined)
      // 서버는 이 방(스레드면 그 노드)을 가리키는 안 읽은 알림도 읽음으로 바꾼다 → 벨·알림함을 다시 받는다
      void qc.invalidateQueries({ queryKey: qk.notifications })
    },
    async setThreadClosed(channelId: string, closed: boolean) {
      const ch = fromChannel(await send<ChannelDto>('POST', `/channels/${channelId}/closed`, { closed }))
      setChannel(ch)
      void qc.invalidateQueries({ queryKey: qk.messages(channelId) })
    },
    async createRoom(input: { type: 'dm' | 'group' | 'channel'; name?: string; members: string[]; spaceId?: string | null }) {
      try {
        const body = { type: input.type.toUpperCase(), name: input.name, memberIds: input.members, spaceId: input.spaceId }
        const ch = fromChannel((await send<OpenedDto>('POST', '/channels', body)).channel)
        setChannel(ch); return ch
      } catch (e) { toast(errorText(e, '대화방을 만들지 못했어요'), { kind: 'warn' }); return undefined }
    },
    async updateRoom(id: string, fields: Partial<Pick<Channel, 'name' | 'muted' | 'hidden'>>) {
      await qc.cancelQueries({ queryKey: qk.channels, exact: true })
      const old = qc.getQueryData<Channel[]>(qk.channels)?.find((c) => c.id === id)
      if (old) setChannel({ ...old, ...fields })
      try { const ch = fromChannel(await send<ChannelDto>('PATCH', `/channels/${id}`, fields)); if (ch.hidden) void qc.invalidateQueries({ queryKey: qk.channels }); else setChannel(ch) }
      catch (e) { if (old) setChannel(old); toast(errorText(e, '저장하지 못했어요'), { kind: 'warn' }) }
    },
    async setRoomMembers(id: string, members: string[]) {
      try {
        // 나를 뺀 목록이면 서버는 본문 없이 204를 준다 (방에서 나감)
        const dto = await send<ChannelDto | undefined>('PUT', `/channels/${id}/members`, { memberIds: members })
        if (!dto) { void qc.invalidateQueries({ queryKey: qk.channels }); return undefined }
        const ch = fromChannel(dto)
        if (me && !ch.members.includes(me.id)) void qc.invalidateQueries({ queryKey: qk.channels }); else setChannel(ch)
        void qc.invalidateQueries({ queryKey: qk.messages(id) })
        return ch
      } catch (e) { toast(errorText(e, '멤버를 바꾸지 못했어요'), { kind: 'warn' }); return undefined }
    },
    /** 다른 대화방에 공유: 원글은 그대로, 그 방에 "공유한 메시지"가 하나 생긴다 */
    async shareMessage(m: Message, to: string) {
      try {
        const copy = fromMessage(await send<MessageDto>('POST', `/messages/${m.id}/share`, { to }))
        void qc.invalidateQueries({ queryKey: qk.messages(to) })
        return copy
      } catch (e) {
        toast(errorText(e, '메시지를 공유하지 못했어요'), { kind: 'warn' })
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
      } catch (e) {
        toast(errorText(e, '노드에 연결하지 못했어요'), { kind: 'warn' })
        return undefined
      }
    },
    async deleteMessage(channelId: string, messageId: string) {
      // 서버는 지운 메시지를 "삭제된 메시지"로 남긴다 (답장·공유가 가리키는 원글이 사라지지 않게)
      qc.setQueryData<Message[]>(qk.messages(channelId), (old) => (old ?? []).map((m) => (m.id === messageId ? { ...m, text: '', files: [], deleted: true } : m)))
      await send('DELETE', `/messages/${messageId}`).catch((e: unknown) => { toast(errorText(e, '메시지를 지우지 못했어요'), { kind: 'warn' }); void qc.invalidateQueries({ queryKey: qk.messages(channelId) }) })
    },
    /** 알림 읽음 (id 또는 'all'). 응답은 알림함 전체다 */
    async readNotification(id: string | 'all') {
      try {
        const list = await send<NotificationDto[]>('POST', `/notifications/${id}/read`)
        qc.setQueryData(qk.notifications, list.map(fromNotification))
      } catch (e) { toast(errorText(e, '알림을 읽음으로 바꾸지 못했어요'), { kind: 'warn' }) }
    },
  }
}
