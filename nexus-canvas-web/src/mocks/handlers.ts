// 가짜 API (MSW). 백엔드가 생기면 이 파일만 끄고 같은 경로를 Spring이 응답한다
// 경로 규칙: /api/<자원>. 응답은 도메인 타입 그대로 (docs/nexus-canvas-web/old/react-spec/01-domain-types.md)
import { http, HttpResponse, delay } from 'msw'
import { ME, spaces, sprints, users } from './seed/base'
import { channels, messages, notifications } from './seed/chat'
import { activityHandlers, linksOf } from './activity'
import { chatHandlers } from './chatMutations'
import { fileHandlers } from './files'
import {
  DEFAULT_NOTIFICATION_PREFERENCES, toChannelDto, toFocusDto, toMessageDto, toNodeDto, toNotificationDto, toSpace,
  type NotificationPreferencesDto,
} from '@/domain/wire'
import { joinOpenSpaces, mutationHandlers, store } from './mutations'

// 화면 확인용 지연 (로딩 상태가 보이도록 아주 짧게)
const wait = () => delay(80)
// 노드·Todo는 쓰기가 반영되는 store에서 읽는다
const db = {
  users, spaces, sprints, channels, messages, notifications,
  get nodes() { return store.nodes },
  get focuses() { return store.focuses },
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/
let notificationPrefs: NotificationPreferencesDto = { ...DEFAULT_NOTIFICATION_PREFERENCES }

/** 테스트용: 사용자 태그와 알림 설정을 처음으로 */
const initialTags = new Map(users.map((u) => [u.id, [...(u.tags ?? [])]]))
const initialUserCount = users.length
export function resetUsers() {
  users.splice(initialUserCount)   // 테스트에서 가입한 사용자 빼기
  for (const u of users) u.tags = [...(initialTags.get(u.id) ?? [])]
  notificationPrefs = { ...DEFAULT_NOTIFICATION_PREFERENCES }
}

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
  // 가짜 API는 사용자가 이미 있다 (처음 실행 아님). 외부 로그인 공급자는 없다
  http.get('/api/auth/setup', () => HttpResponse.json({ needsSetup: false })),
  http.get('/api/auth/providers', () => HttpResponse.json([])),
  http.get('/api/auth/pending', () => HttpResponse.json({ message: '외부 로그인 정보가 없습니다' }, { status: 404 })),
  http.post<never, { loginId?: string; email?: string; name?: string; password?: string }>('/api/auth/register', async ({ request }) => {
    await wait()
    const b = await request.json()
    if (!b.loginId?.trim() || !b.email?.trim() || !b.name?.trim() || !b.password) return HttpResponse.json({ message: '모든 칸을 채워 주세요' }, { status: 400 })
    if (db.users.some((u) => u.loginId === b.loginId)) return HttpResponse.json({ message: '이미 사용 중인 아이디입니다' }, { status: 409 })
    const u = { id: `u${db.users.length + 1}`, loginId: b.loginId.trim(), name: b.name.trim(), role: 'user' as const, color: '#6366f1', tags: [] }
    db.users.push(u)
    joinOpenSpaces(u.id)   // 전체 공개 스페이스에는 가입하면 바로 멤버가 된다 (서버와 같다)
    return HttpResponse.json(u, { status: 201 })
  }),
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
  http.get('/api/me/notification-preferences', async () => {
    await wait()
    return HttpResponse.json(notificationPrefs)
  }),
  http.put<never, Partial<NotificationPreferencesDto>>('/api/me/notification-preferences', async ({ request }) => {
    await wait()
    const b = await request.json()
    const flags = [b.browser, b.mail, b.nodeStatus, b.channelAll, b.direct, b.quiet]
    if (flags.some((v) => typeof v !== 'boolean')) return HttpResponse.json({ message: '알림 설정 값이 모두 필요합니다' }, { status: 400 })
    const quietFrom = b.quietFrom?.trim() || DEFAULT_NOTIFICATION_PREFERENCES.quietFrom
    const quietTo = b.quietTo?.trim() || DEFAULT_NOTIFICATION_PREFERENCES.quietTo
    if (!HHMM.test(quietFrom) || !HHMM.test(quietTo)) return HttpResponse.json({ message: '방해 금지 시간은 HH:mm 형식이어야 합니다' }, { status: 400 })
    notificationPrefs = {
      browser: b.browser!, mail: b.mail!, nodeStatus: b.nodeStatus!, channelAll: b.channelAll!, direct: b.direct!, quiet: b.quiet!, quietFrom, quietTo,
    }
    return HttpResponse.json(notificationPrefs)
  }),
  http.get('/api/users', async () => { await wait(); return HttpResponse.json(db.users) }),
  http.get('/api/spaces', async () => {
    await wait()
    return HttpResponse.json(db.spaces.filter((p) => p.members.includes(ME)).map(toSpace))
  }),
  http.get('/api/spaces/:pid/nodes', async ({ params }) => {
    await wait()
    return HttpResponse.json(db.nodes.filter((n) => n.spaceId === params.pid && !n.deleted).map(toNodeDto))
  }),
  http.get('/api/spaces/:pid/sprints', async ({ params }) => {
    await wait()
    return HttpResponse.json(db.sprints.filter((s) => s.spaceId === params.pid))
  }),
  http.get('/api/focuses', async () => { await wait(); return HttpResponse.json(db.focuses.filter((t) => t.ownerId === ME).map(toFocusDto)) }),
  http.get('/api/channels', async () => {
    await wait()
    // 숨긴 대화도 hidden: true로 함께 보낸다 (목록 맨 아래 "숨긴 대화"에서 다시 보이게 하려고)
    return HttpResponse.json(db.channels.filter((c) => c.members.includes(ME)).map(toChannelDto))
  }),
  // 메시지는 최근 것부터 한 쪽씩 (오래된 순). before = 이 메시지보다 오래된 것, hasNext = 더 오래된 쪽이 있다 (서버와 같다)
  http.get('/api/channels/:cid/messages', async ({ params, request }) => {
    await wait()
    const q = new URL(request.url).searchParams
    const size = Math.min(Number(q.get('size')) || 50, 100), before = q.get('before')
    const all = db.messages.filter((m) => m.channelId === params.cid)
    const end = before ? Math.max(0, all.findIndex((m) => m.id === before)) : all.length
    // 기존 노드에 연결한 메시지는 linkedNodeIds를 붙여 보낸다
    const page = all.slice(Math.max(0, end - size), end).map((m) => {
      const ids = linksOf(m.id)
      return toMessageDto(ids.length ? { ...m, linkedNodeIds: ids } : m)
    })
    return HttpResponse.json({ messages: page, hasNext: end - size > 0 })
  }),
  http.get('/api/notifications', async () => { await wait(); return HttpResponse.json(db.notifications.map(toNotificationDto)) }),
]
