// 가짜 API: 메시지 보내기 · 스레드 만들기 · 읽음 · 알림 읽음 · 메시지 검색
import { http, HttpResponse, delay } from 'msw'
import { isDone } from '@/domain/nodeRules'
import type { Channel, Message } from '@/domain/types'
import { ME, projects } from './seed/base'
import { channels, messages, notifications } from './seed/chat'
import { store } from './mutations'

const wait = () => delay(50)
let seq = 1000

/** 노드 스레드 찾기. 없으면 만든다 (노드 하나당 스레드 하나) */
export function threadFor(nodeId: string): Channel | null {
  const found = channels.find((c) => c.type === 'thread' && c.nodeId === nodeId)
  if (found) return found
  const node = store.nodes.find((n) => n.id === nodeId)
  const p = node && projects.find((x) => x.id === node.projectId)
  if (!node || !p) return null
  const th: Channel = { id: `th-${nodeId}`, type: 'thread', projectId: p.id, name: nodeId, nodeId, members: [...p.members], closed: isDone(p, node), unread: 0, muted: false, hidden: false }
  channels.push(th)
  return th
}

type SendBody = { text: string; replyTo?: string | null; alsoTo?: string | null }

export const chatHandlers = [
  http.post<{ nodeId: string }>('/api/threads/:nodeId', async ({ params }) => {
    await wait()
    const th = threadFor(params.nodeId)
    return th ? HttpResponse.json(th) : HttpResponse.json({ message: '없는 노드' }, { status: 404 })
  }),
  // 보내기. alsoTo가 있으면 그 채널에도 "스레드에서 보낸 답글"로 함께 남긴다
  http.post<{ cid: string }, SendBody>('/api/channels/:cid/messages', async ({ params, request }) => {
    await wait()
    const ch = channels.find((c) => c.id === params.cid)
    const body = await request.json()
    if (!ch || !body.text?.trim()) return HttpResponse.json({ message: '보낼 수 없습니다' }, { status: 400 })
    if (ch.type === 'thread' && ch.closed) return HttpResponse.json({ message: '종료된 스레드입니다' }, { status: 409 })
    const msg: Message = { id: `m${++seq}`, channelId: ch.id, userId: ME, at: new Date().toISOString(), text: body.text.trim(), files: [], replyTo: body.replyTo ?? null, readBy: 0 }
    messages.push(msg)
    if (body.alsoTo && ch.nodeId) messages.push({ ...msg, id: `m${++seq}`, channelId: body.alsoTo, fromThreadNodeId: ch.nodeId })
    return HttpResponse.json(msg, { status: 201 })
  }),
  http.post<{ cid: string }>('/api/channels/:cid/read', async ({ params }) => {
    await wait()
    const ch = channels.find((c) => c.id === params.cid)
    if (ch) ch.unread = 0
    return HttpResponse.json(ch ?? null)
  }),
  // 스레드 종료 / 다시 열기 (노드 상태와 따로 수동으로)
  http.post<{ cid: string }, { closed: boolean }>('/api/channels/:cid/closed', async ({ params, request }) => {
    await wait()
    const ch = channels.find((c) => c.id === params.cid)
    if (!ch || ch.type !== 'thread') return HttpResponse.json({ message: '스레드가 아닙니다' }, { status: 400 })
    ch.closed = (await request.json()).closed
    messages.push({ id: `m${++seq}`, channelId: ch.id, userId: 'system', at: new Date().toISOString(), text: ch.closed ? '스레드가 종료되었습니다' : '스레드가 다시 열렸습니다', files: [], replyTo: null, readBy: 0 })
    return HttpResponse.json(ch)
  }),
  http.post<{ id: string }>('/api/notifications/:id/read', async ({ params }) => {
    await wait()
    for (const n of notifications) if (params.id === 'all' || n.id === params.id) n.read = true
    return HttpResponse.json(notifications)
  }),
  // 메시지 검색 (실제 서버는 PostgreSQL 전문 검색 예정). 내가 속한 대화만
  http.get('/api/search/messages', async ({ request }) => {
    await wait()
    const q = (new URL(request.url).searchParams.get('q') ?? '').trim().toLowerCase()
    const mine = new Set(channels.filter((c) => c.members.includes(ME)).map((c) => c.id))
    const hits = q ? messages.filter((m) => mine.has(m.channelId) && m.text.toLowerCase().includes(q)).slice(-20).reverse() : []
    return HttpResponse.json(hits)
  }),
]

/** 테스트용: 채팅 데이터 처음으로 */
const initial = { channels: channels.map((c) => ({ ...c })), messages: [...messages], notifications: notifications.map((n) => ({ ...n })) }
export function resetChat() {
  channels.splice(0, channels.length, ...initial.channels.map((c) => ({ ...c })))
  messages.splice(0, messages.length, ...initial.messages)
  notifications.splice(0, notifications.length, ...initial.notifications.map((n) => ({ ...n })))
}
