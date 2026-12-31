// 가짜 API: 노드 활동 (시스템 기록 · 댓글) + 노드를 언급한 대화
import { isSystemMessage } from '@/domain/messages'
import { http, HttpResponse, delay } from 'msw'
import type { Activity } from '@/domain/types'
import { toActivityDto } from '@/domain/wire'
import { ME } from './seed/base'
import { channels, messages } from './seed/chat'

let seq = 1
const log: Activity[] = []
/** "기존 노드에 연결"로 붙인 메시지 ↔ 노드 (#언급과 별개) */
const links: { messageId: string; nodeId: string }[] = []

/** 메시지에 연결된 노드 (메시지 조회 응답의 linkedNodeIds) */
export const linksOf = (messageId: string) => links.filter((l) => l.messageId === messageId).map((l) => l.nodeId)

/** 노드 수정 때 시스템 기록 남기기 */
export function logActivity(nodeId: string, text: string, userId: string = ME) {
  log.push({ id: `a${++seq}`, nodeId, userId, at: new Date().toISOString(), kind: 'system', text })
}

/**
 * 이 노드와 관계된 메시지: #번호로 언급했거나 이 노드에 연결한 메시지 (내가 속한 대화만).
 * withThread = 그 노드의 스레드 자체도 넣을지 (활동에서는 빼고, 첨부 파일 모으기에서는 넣는다)
 */
export function relatedMessages(nodeId: string, withThread = false) {
  // 손으로 친 #번호와 서버가 저장하는 #[번호](노드 ID)를 둘 다 언급으로 본다
  const re = new RegExp(`#(?:${nodeId}(?![\\d-])|\\[[^\\]]*\\]\\(${nodeId}\\))`)
  const mine = new Map(channels.filter((c) => c.members.includes(ME)).map((c) => [c.id, c]))
  const linked = new Set(links.filter((l) => l.nodeId === nodeId).map((l) => l.messageId))
  return messages.filter((m) => {
    const ch = mine.get(m.channelId)
    if (!ch || isSystemMessage(m)) return false
    if (ch.type === 'thread' && ch.nodeId === nodeId) return withThread
    return re.test(m.text) || linked.has(m.id)
  }).map((m) => ({ m, how: (linked.has(m.id) && !re.test(m.text) ? '연결' : mine.get(m.channelId)!.type === 'thread' ? '스레드' : '언급') as Activity['how'] }))
}

function chatOf(nodeId: string): Activity[] {
  return relatedMessages(nodeId).map(({ m, how }) => ({
    id: `chat-${m.id}`, nodeId, userId: m.userId, at: m.at, kind: 'chat', text: m.text, messageId: m.id, channelId: m.channelId, how,
  }))
}

export const activityHandlers = [
  // 메시지를 기존 노드에 연결 (목록 통째로 교체). 응답 = 연결된 노드 ID 목록
  http.put<{ mid: string }, { nodeIds: string[] }>('/api/messages/:mid/links', async ({ params, request }) => {
    await delay(50)
    const m = messages.find((x) => x.id === params.mid)
    if (!m || isSystemMessage(m)) return HttpResponse.json({ message: '연결할 수 없는 메시지입니다' }, { status: 400 })
    const ids = [...new Set((await request.json()).nodeIds)]
    for (let i = links.length - 1; i >= 0; i--) if (links[i]!.messageId === m.id) links.splice(i, 1)
    links.push(...ids.map((nodeId) => ({ messageId: m.id, nodeId })))
    return HttpResponse.json(ids)
  }),
  http.get<{ id: string }>('/api/nodes/:id/activities', async ({ params }) => {
    await delay(50)
    const all = [...log.filter((a) => a.nodeId === params.id), ...chatOf(params.id)]
    return HttpResponse.json(all.sort((a, b) => b.at.localeCompare(a.at)).map(toActivityDto))
  }),
  http.post<{ id: string }, { text: string }>('/api/nodes/:id/comments', async ({ params, request }) => {
    await delay(50)
    const text = (await request.json()).text?.trim()
    if (!text) return HttpResponse.json({ message: '내용을 입력해 주세요' }, { status: 400 })
    const a: Activity = { id: `a${++seq}`, nodeId: params.id, userId: ME, at: new Date().toISOString(), kind: 'comment', text }
    log.push(a)
    return HttpResponse.json(toActivityDto(a), { status: 201 })
  }),
]

export function resetActivity() { log.splice(0, log.length); links.splice(0, links.length) }
