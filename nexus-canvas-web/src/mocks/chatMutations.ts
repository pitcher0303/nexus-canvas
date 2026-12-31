// 가짜 API: 메시지 보내기 · 스레드 만들기 · 읽음 · 알림 읽음 · 메시지 검색
import { isSystemMessage } from '@/domain/messages'
import { http, HttpResponse, delay } from 'msw'
import { isDone } from '@/domain/nodeRules'
import type { Channel, Message } from '@/domain/types'
import { toChannelDto, toMessageDto, toNotificationDto } from '@/domain/wire'
import { uploadedRef } from './files'
import { ME, spaces, users } from './seed/base'
import { channels, messages, notifications } from './seed/chat'
import { store } from './mutations'

const wait = () => delay(50)
let seq = 1000

/** 노드 스레드 찾기. 없으면 만든다 (노드 하나당 스레드 하나) */
export function threadFor(nodeId: string): Channel | null {
  const found = channels.find((c) => c.type === 'thread' && c.nodeId === nodeId)
  if (found) return found
  const node = store.nodes.find((n) => n.id === nodeId)
  const p = node && spaces.find((x) => x.id === node.spaceId)
  if (!node || !p) return null
  const th: Channel = { id: `th-${nodeId}`, type: 'thread', spaceId: p.id, name: nodeId, nodeId, members: [...p.members], closed: isDone(p, node), unread: 0, muted: false, hidden: false }
  channels.push(th)
  return th
}

/** fileIds = 먼저 POST /files로 올린 파일의 ID. 글 없이 파일만 보내도 된다 */
type SendBody = { text?: string; replyTo?: string | null; alsoTo?: string | null; fileIds?: string[] }
const opened = (ch: Channel, created: boolean) => HttpResponse.json({ channel: toChannelDto(ch), created }, { status: created ? 201 : 200 })

export const chatHandlers = [
  http.post<{ nodeId: string }>('/api/threads/:nodeId', async ({ params }) => {
    await wait()
    const existed = channels.some((c) => c.type === 'thread' && c.nodeId === params.nodeId)
    const th = threadFor(params.nodeId)
    return th ? opened(th, !existed) : HttpResponse.json({ message: '없는 노드' }, { status: 404 })
  }),
  // 보내기. alsoTo가 있으면 그 채널에도 "스레드에서 보낸 답글"로 함께 남긴다
  http.post<{ cid: string }, SendBody>('/api/channels/:cid/messages', async ({ params, request }) => {
    await wait()
    const ch = channels.find((c) => c.id === params.cid)
    const body = await request.json()
    const files = (body.fileIds ?? []).flatMap((id) => uploadedRef(id) ?? [])
    if (!ch || (!body.text?.trim() && !files.length)) return HttpResponse.json({ message: '보낼 수 없습니다' }, { status: 400 })
    if (ch.type === 'thread' && ch.closed) return HttpResponse.json({ message: '종료된 스레드입니다' }, { status: 409 })
    const msg: Message = { id: `m${++seq}`, channelId: ch.id, userId: ME, at: new Date().toISOString(), text: (body.text ?? '').trim(), files, replyTo: body.replyTo ?? null, readBy: 0 }
    messages.push(msg)
    if (body.alsoTo && ch.nodeId) messages.push({ ...msg, id: `m${++seq}`, channelId: body.alsoTo, fromThreadNodeId: ch.nodeId })
    return HttpResponse.json(toMessageDto(msg), { status: 201 })
  }),
  http.post<{ cid: string }>('/api/channels/:cid/read', async ({ params }) => {
    await wait()
    const ch = channels.find((c) => c.id === params.cid)
    if (!ch) return HttpResponse.json({ message: '없는 대화방' }, { status: 404 })
    ch.unread = 0
    // 서버처럼 이 방(스레드면 그 노드)을 가리키는 안 읽은 알림도 읽음
    for (const n of notifications) {
      if ((n.target.kind === 'room' && n.target.id === ch.id) || (n.target.kind === 'thread' && n.target.id === ch.nodeId)) n.read = true
    }
    return HttpResponse.json(toChannelDto(ch))
  }),
  // 스레드 종료 / 다시 열기 (노드 상태와 따로 수동으로)
  http.post<{ cid: string }, { closed: boolean }>('/api/channels/:cid/closed', async ({ params, request }) => {
    await wait()
    const ch = channels.find((c) => c.id === params.cid)
    if (!ch || ch.type !== 'thread') return HttpResponse.json({ message: '스레드가 아닙니다' }, { status: 400 })
    ch.closed = (await request.json()).closed
    messages.push({ id: `m${++seq}`, channelId: ch.id, userId: ME, kind: 'system', systemType: ch.closed ? 'thread_closed' : 'thread_reopened', at: new Date().toISOString(), text: ch.closed ? '스레드가 종료되었습니다' : '스레드가 다시 열렸습니다', files: [], replyTo: null, readBy: 0 })
    return HttpResponse.json(toChannelDto(ch))
  }),
  // 새 대화: 1:1(이미 있으면 그 방) · 그룹(프로젝트 없음) · 프로젝트 채널
  http.post<never, { type: string; name?: string; memberIds?: string[]; spaceId?: string | null }>('/api/channels', async ({ request }) => {
    await wait()
    const b = await request.json(), type = b.type.toLowerCase() as Channel['type']
    const members = [...new Set([ME, ...(b.memberIds ?? [])])]
    if (type === 'dm') {
      const other = members.find((m) => m !== ME)
      const found = channels.find((c) => c.type === 'dm' && c.members.includes(ME) && other && c.members.includes(other))
      if (found) { found.hidden = false; return opened(found, false) }
      if (!other) return HttpResponse.json({ message: '상대를 골라 주세요' }, { status: 400 })
    }
    if (type !== 'dm' && !b.name?.trim()) return HttpResponse.json({ message: '이름이 필요합니다' }, { status: 400 })
    const ch: Channel = { id: `r${++seq}`, type, spaceId: type === 'channel' ? b.spaceId ?? null : null, name: b.name?.trim() || '', members, unread: 0, muted: false, hidden: false }
    channels.push(ch)
    return opened(ch, true)
  }),
  // 이름 변경 · 알림 끄기 · 숨기기(1:1·나와의 대화)
  http.patch<{ cid: string }, { name?: string; muted?: boolean; hidden?: boolean }>('/api/channels/:cid', async ({ params, request }) => {
    await wait()
    const ch = channels.find((c) => c.id === params.cid), b = await request.json()
    if (!ch) return HttpResponse.json({ message: '없는 대화방' }, { status: 404 })
    if (b.name !== undefined) ch.name = b.name.trim() || ch.name
    if (b.muted !== undefined) ch.muted = b.muted
    if (b.hidden !== undefined) ch.hidden = b.hidden
    return HttpResponse.json(toChannelDto(ch))
  }),
  // 멤버 바꾸기 (초대·내보내기·나가기). 나를 빼면 목록에서 사라지고 본문 없이 204 (서버와 같다)
  http.put<{ cid: string }, { memberIds: string[] }>('/api/channels/:cid/members', async ({ params, request }) => {
    await wait()
    const ch = channels.find((c) => c.id === params.cid), { memberIds } = await request.json()
    if (!ch || ch.type === 'self' || ch.type === 'dm') return HttpResponse.json({ message: '멤버를 바꿀 수 없는 대화방입니다' }, { status: 400 })
    const before = new Set(ch.members)
    ch.members = [...new Set(memberIds)]
    const names = (ids: string[]) => ids.map((id) => users.find((u) => u.id === id)?.name ?? id).join(', ')
    const added = ch.members.filter((m) => !before.has(m)), removed = [...before].filter((m) => !ch.members.includes(m))
    const note = [added.length && `${names(added)}님이 들어왔습니다`, removed.length && `${names(removed)}님이 나갔습니다`].filter(Boolean).join(' · ')
    if (note) messages.push({ id: `m${++seq}`, channelId: ch.id, userId: ME, kind: 'system', systemType: added.length ? 'member_joined' : 'member_left', at: new Date().toISOString(), text: note, files: [], replyTo: null, readBy: 0 })
    return ch.members.includes(ME) ? HttpResponse.json(toChannelDto(ch)) : new HttpResponse(null, { status: 204 })
  }),
  // 메시지 공유: 원글은 그대로 두고 다른 방에 "공유한 메시지"로 하나 더 남긴다 (보낸 사람 = 나, sharedFrom = 원글 정보).
  // 누구 메시지든(시스템 안내 제외), 원래 방과 공유할 방 모두 내가 속해야 한다
  http.post<{ mid: string }, { to: string }>('/api/messages/:mid/share', async ({ params, request }) => {
    await wait()
    const { to } = await request.json()
    const m = messages.find((x) => x.id === params.mid)
    const target = channels.find((c) => c.id === to)
    const src = m && channels.find((c) => c.id === m.channelId)
    if (!m || isSystemMessage(m) || !src?.members.includes(ME)) return HttpResponse.json({ message: '공유할 수 없는 메시지입니다' }, { status: 403 })
    if (!target || !target.members.includes(ME) || target.id === m.channelId) return HttpResponse.json({ message: '공유할 수 없는 대화방입니다' }, { status: 400 })
    if (target.type === 'thread' && target.closed) return HttpResponse.json({ message: '종료된 스레드입니다' }, { status: 409 })
    // 공유한 것을 다시 공유하면 처음 원글을 가리킨다
    const origin = m.sharedFrom ?? { channelId: m.channelId, messageId: m.id, userId: m.userId, at: m.at }
    const copy: Message = { id: `m${++seq}`, channelId: target.id, userId: ME, at: new Date().toISOString(), text: m.text, files: [...m.files], replyTo: null, readBy: 0, sharedFrom: origin }
    messages.push(copy)
    return HttpResponse.json(toMessageDto(copy), { status: 201 })
  }),
  // 지우기: 내 메시지만. 목록에는 "삭제된 메시지"로 남고 글·파일은 비운다 (서버와 같다)
  http.delete<{ mid: string }>('/api/messages/:mid', async ({ params }) => {
    await wait()
    const m = messages.find((x) => x.id === params.mid && x.userId === ME)
    if (!m) return HttpResponse.json({ message: '내 메시지만 지울 수 있습니다' }, { status: 403 })
    Object.assign(m, { text: '', files: [], deleted: true })
    return new HttpResponse(null, { status: 204 })
  }),
  http.post<{ id: string }>('/api/notifications/:id/read', async ({ params }) => {
    await wait()
    for (const n of notifications) if (params.id === 'all' || n.id === params.id) n.read = true
    return HttpResponse.json(notifications.map(toNotificationDto))
  }),
  // 메시지 검색 (실제 서버는 PostgreSQL 전문 검색 예정). 내가 속한 대화만
  http.get('/api/search/messages', async ({ request }) => {
    await wait()
    const q = (new URL(request.url).searchParams.get('q') ?? '').trim().toLowerCase()
    const mine = new Set(channels.filter((c) => c.members.includes(ME)).map((c) => c.id))
    const hits = q ? messages.filter((m) => mine.has(m.channelId) && !m.deleted && !isSystemMessage(m) && m.text.toLowerCase().includes(q)).slice(-20).reverse() : []
    return HttpResponse.json(hits.map(toMessageDto))
  }),
]

/** 테스트용: 채팅 데이터 처음으로 */
// 메시지는 옮기기에서 고쳐 쓰므로 하나씩 복사해 둔다
const initial = { channels: channels.map((c) => ({ ...c })), messages: messages.map((m) => ({ ...m })), notifications: notifications.map((n) => ({ ...n })) }
export function resetChat() {
  channels.splice(0, channels.length, ...initial.channels.map((c) => ({ ...c })))
  messages.splice(0, messages.length, ...initial.messages.map((m) => ({ ...m })))
  notifications.splice(0, notifications.length, ...initial.notifications.map((n) => ({ ...n })))
}
