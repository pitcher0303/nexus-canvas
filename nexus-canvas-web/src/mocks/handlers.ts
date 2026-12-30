// 가짜 API (MSW). 백엔드가 생기면 이 파일만 끄고 같은 경로를 Spring이 응답한다
// 경로 규칙: /api/<자원>. 응답은 도메인 타입 그대로 (docs/nexus-canvas-web/old/react-spec/01-domain-types.md)
import { http, HttpResponse, delay } from 'msw'
import { ME, spaces, sprints, users } from './seed/base'
import { channels, messages, notifications } from './seed/chat'
import { activityHandlers, linksOf } from './activity'
import { chatHandlers } from './chatMutations'
import { fileHandlers } from './files'
import { toSpace } from '@/domain/wire'
import { mutationHandlers, store } from './mutations'

// 화면 확인용 지연 (로딩 상태가 보이도록 아주 짧게)
const wait = () => delay(80)
// 노드·Todo는 쓰기가 반영되는 store에서 읽는다
const db = {
  users, spaces, sprints, channels, messages, notifications,
  get nodes() { return store.nodes },
  get focuses() { return store.focuses },
}

/** 테스트용: 사용자 태그를 처음으로 */
const initialTags = new Map(users.map((u) => [u.id, [...(u.tags ?? [])]]))
export function resetUsers() { for (const u of users) u.tags = [...(initialTags.get(u.id) ?? [])] }

export const handlers = [
  ...mutationHandlers,
  ...chatHandlers,
  ...activityHandlers,
  ...fileHandlers,
  // 가짜 로그인: 있는 아이디 + 비밀번호 아무거나(빈 값 제외)
  http.post('/api/auth/login', async ({ request }) => {
    await wait()
    const b = (await request.json()) as { loginId?: string; password?: string }
    const u = db.users.find((x) => x.loginId === b.loginId)
    return u && b.password ? HttpResponse.json(u) : HttpResponse.json({ message: '아이디 또는 비밀번호가 맞지 않아요' }, { status: 401 })
  }),
  http.post('/api/auth/logout', () => new HttpResponse(null, { status: 204 })),
  http.get('/api/me', async () => { await wait(); return HttpResponse.json(db.users.find((u) => u.id === ME)) }),
  // 내 태그 바꾸기: 앞의 # 떼고, 공백 정리, 중복 제거, 한 개 20자 · 최대 10개
  http.patch<never, { tags?: string[] }>('/api/me', async ({ request }) => {
    await wait()
    const me = db.users.find((u) => u.id === ME)!, b = await request.json()
    if (b.tags) {
      const tags = [...new Set(b.tags.map((t) => t.replace(/^#+/, '').trim().replace(/\s+/g, ' ')).filter(Boolean))]
      if (tags.some((t) => t.length > 20)) return HttpResponse.json({ message: '태그는 20자까지입니다' }, { status: 400 })
      if (tags.length > 10) return HttpResponse.json({ message: '태그는 10개까지입니다' }, { status: 400 })
      me.tags = tags
    }
    return HttpResponse.json(me)
  }),
  http.get('/api/users', async () => { await wait(); return HttpResponse.json(db.users) }),
  http.get('/api/spaces', async () => {
    await wait()
    return HttpResponse.json(db.spaces.filter((p) => p.members.includes(ME)).map(toSpace))
  }),
  http.get('/api/spaces/:pid/nodes', async ({ params }) => {
    await wait()
    return HttpResponse.json(db.nodes.filter((n) => n.spaceId === params.pid))
  }),
  http.get('/api/spaces/:pid/sprints', async ({ params }) => {
    await wait()
    return HttpResponse.json(db.sprints.filter((s) => s.spaceId === params.pid))
  }),
  http.get('/api/focuses', async () => { await wait(); return HttpResponse.json(db.focuses.filter((t) => t.ownerId === ME)) }),
  http.get('/api/channels', async () => {
    await wait()
    // 숨긴 대화도 hidden: true로 함께 보낸다 (목록 맨 아래 "숨긴 대화"에서 다시 보이게 하려고)
    return HttpResponse.json(db.channels.filter((c) => c.members.includes(ME)))
  }),
  http.get('/api/channels/:cid/messages', async ({ params }) => {
    await wait()
    // 기존 노드에 연결한 메시지는 linkedNodeIds를 붙여 보낸다
    return HttpResponse.json(db.messages.filter((m) => m.channelId === params.cid).map((m) => {
      const ids = linksOf(m.id)
      return ids.length ? { ...m, linkedNodeIds: ids } : m
    }))
  }),
  http.get('/api/notifications', async () => { await wait(); return HttpResponse.json(db.notifications) }),
]
