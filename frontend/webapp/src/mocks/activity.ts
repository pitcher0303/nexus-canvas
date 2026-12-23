// 가짜 API: 노드 활동 (시스템 기록 · 댓글) + 노드를 언급한 대화
import { http, HttpResponse, delay } from 'msw'
import type { Activity } from '@/domain/types'
import { ME } from './seed/base'
import { channels, messages } from './seed/chat'

let seq = 1
const log: Activity[] = []

/** 노드 수정 때 시스템 기록 남기기 */
export function logActivity(nodeId: string, text: string, userId: string = ME) {
  log.push({ id: `a${++seq}`, nodeId, userId, at: new Date().toISOString(), kind: 'system', text })
}

/** 이 노드를 #번호로 언급한 메시지 (내가 속한 대화만, 스레드 자체는 뺀다) */
function chatOf(nodeId: string): Activity[] {
  const re = new RegExp(`#${nodeId}(?![\\d-])`)
  const mine = new Map(channels.filter((c) => c.members.includes(ME) && !(c.type === 'thread' && c.nodeId === nodeId)).map((c) => [c.id, c]))
  return messages.filter((m) => mine.has(m.channelId) && m.userId !== 'system' && re.test(m.text)).map((m) => ({
    id: `chat-${m.id}`, nodeId, userId: m.userId, at: m.at, kind: 'chat', text: m.text, messageId: m.id, channelId: m.channelId,
    how: mine.get(m.channelId)!.type === 'thread' ? '스레드' : '언급',
  }))
}

export const activityHandlers = [
  http.get<{ id: string }>('/api/nodes/:id/activity', async ({ params }) => {
    await delay(50)
    const all = [...log.filter((a) => a.nodeId === params.id), ...chatOf(params.id)]
    return HttpResponse.json(all.sort((a, b) => b.at.localeCompare(a.at)))
  }),
  http.post<{ id: string }, { text: string }>('/api/nodes/:id/comments', async ({ params, request }) => {
    await delay(50)
    const text = (await request.json()).text?.trim()
    if (!text) return HttpResponse.json({ message: '내용을 입력해 주세요' }, { status: 400 })
    const a: Activity = { id: `a${++seq}`, nodeId: params.id, userId: ME, at: new Date().toISOString(), kind: 'comment', text }
    log.push(a)
    return HttpResponse.json(a, { status: 201 })
  }),
]

export function resetActivity() { log.splice(0, log.length) }
