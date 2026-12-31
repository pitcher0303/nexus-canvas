// API 클라이언트 + TanStack Query 훅. 화면은 fetch를 직접 쓰지 않고 여기 훅만 쓴다
import { useQueries, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { Message, Node, Space, Sprint } from './types'
import {
  fromChannel, fromFocus, fromMessage, fromNode, fromNodeFile, fromNotification, fromNotificationPreferences, fromSpace, fromUser,
  type ChannelDto, type FocusDto, type MessageDto, type MessagePageDto, type NodeDto, type NodeFileDto, type NotificationDto,
  type NotificationPreferencesDto, type SpaceDto, type UserDto,
} from './wire'

/** 메시지를 한 번에 읽는 개수 (서버 기본 50, 최대 100) */
const MESSAGE_PAGE = 50

/** message = 서버가 준 사람이 읽을 문장(`{ "message": "…" }`). 없으면 `GET /x → 404` 꼴 */
export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

/** 서버가 준 사람이 읽을 문장(400·403·409 …). 서버에 닿지 못했거나 500이면 기본 문장 */
export const errorText = (e: unknown, fallback: string) => (e instanceof ApiError && e.status < 500 ? e.message : fallback)

/** 로그인이 필요할 때(401) 부를 곳. 앱이 시작할 때 한 번 정한다 (로그인 화면으로 보내기) */
let onUnauthorized: (() => void) | null = null
export const setUnauthorizedHandler = (fn: (() => void) | null) => { onUnauthorized = fn }

async function request<T>(method: string, path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, { method, ...init })
  if (!res.ok) {
    const body = await res.json().catch(() => null) as { message?: unknown } | null
    // 로그인·가입 요청의 401은 "아이디·비밀번호가 틀림"이라 로그인 화면으로 다시 보내지 않는다
    if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized?.()
    throw new ApiError(res.status, typeof body?.message === 'string' && body.message ? body.message : `${method} ${path} → ${res.status}`)
  }
  // 204(본문 없음)이거나 본문이 비어 있으면 undefined
  const text = res.status === 204 ? '' : await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const api = <T>(path: string, init?: RequestInit) =>
  request<T>(init?.method ?? 'GET', path, { headers: { 'Content-Type': 'application/json' }, ...init })

// Query 키는 한곳에서 관리 (무효화·실시간 갱신 때 같은 키를 쓴다)
export const qk = {
  me: ['me'] as const,
  users: ['users'] as const,
  spaces: ['spaces'] as const,
  nodes: (spaceId: string) => ['spaces', spaceId, 'nodes'] as const,
  /** 삭제된 노드 (휴지통). nodes와 키 모양이 달라 노드 캐시 훑기(cachedNodes)에 섞이지 않는다 */
  deletedNodes: (spaceId: string) => ['spaces', spaceId, 'deleted'] as const,
  sprints: (spaceId: string) => ['spaces', spaceId, 'sprints'] as const,
  focuses: ['focuses'] as const,
  channels: ['channels'] as const,
  messages: (channelId: string) => ['channels', channelId, 'messages'] as const,
  hasOlder: (channelId: string) => ['channels', channelId, 'hasOlder'] as const,
  notifications: ['notifications'] as const,
  notificationPreferences: ['me', 'notificationPreferences'] as const,
  /** 노드 첨부 파일 / 프로젝트의 노드별 첨부 수 */
  nodeFiles: (nodeId: string) => ['nodeFiles', nodeId] as const,
  fileCounts: (spaceId: string) => ['fileCounts', spaceId] as const,
}

/** 첨부 파일이 바뀌었을 때 (노드에 올리기·떼기, 파일 붙은 메시지 보내기) 노드 첨부 목록·수를 전부 다시 받는다 */
export function refreshNodeFiles(qc: QueryClient) {
  void qc.invalidateQueries({ queryKey: ['nodeFiles'] })
  void qc.invalidateQueries({ queryKey: ['fileCounts'] })
}

/** 쓰기 요청 도우미 */
export const send = <T>(method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: unknown) =>
  method === 'DELETE' ? request<T>(method, path, {}) : api<T>(path, { method, body: JSON.stringify(body ?? {}) })

/** 모든 프로젝트의 노드를 합쳐서 (노드 번호로 찾기·NodePicker·Todo 연결용) */
export function useAllNodes(): Node[] {
  const spaces = useSpaces().data ?? []
  return useQueries({
    queries: spaces.map((p) => ({ queryKey: qk.nodes(p.id), queryFn: () => fetchNodes(p.id) })),
    combine: (rs) => rs.flatMap((r) => r.data ?? []),
  })
}

/** 스페이스의 노드 전부 (삭제되지 않은 것) */
export const fetchNodes = (spaceId: string) => api<NodeDto[]>(`/spaces/${spaceId}/nodes`).then((list) => list.map(fromNode))

/** 받아 둔 노드 캐시 전부 (스페이스별 노드 목록) */
export const cachedNodes = (qc: QueryClient) =>
  qc.getQueriesData<Node[]>({ queryKey: ['spaces'], predicate: (q) => q.queryKey[2] === 'nodes' }).flatMap(([, list]) => list ?? [])

/** 번호(NX-104)로 노드 ID를 찾는다 (사용자가 글에 #NX-104로 적었을 때 서버 API용 ID로 바꾼다). 받아 둔 캐시에서만 찾는다 */
export const nodeIdByKey = (qc: QueryClient, key: string) => cachedNodes(qc).find((n) => n.key === key)?.id

/** 노드 ID로 노드를 찾는다. 받아 둔 캐시를 먼저 훑고, 없으면 스페이스별 노드 목록을 받아 온다 */
export async function findNode(qc: QueryClient, spaces: Space[], id: string): Promise<Node | undefined> {
  for (const s of spaces) { const hit = qc.getQueryData<Node[]>(qk.nodes(s.id))?.find((n) => n.id === id); if (hit) return hit }
  for (const s of spaces) {
    const list = await qc.ensureQueryData({ queryKey: qk.nodes(s.id), queryFn: () => fetchNodes(s.id) })
    const hit = list.find((n) => n.id === id)
    if (hit) return hit
  }
  return undefined
}

export const useMe = () => useQuery({ queryKey: qk.me, queryFn: () => api<UserDto>('/me').then(fromUser) })
export const useUsers = () => useQuery({ queryKey: qk.users, queryFn: () => api<UserDto[]>('/users').then((list) => list.map(fromUser)) })
export const useSpaces = () => useQuery({ queryKey: qk.spaces, queryFn: () => api<SpaceDto[]>('/spaces').then((list) => list.map(fromSpace)) })
export const useNodes = (spaceId: string) =>
  useQuery({ queryKey: qk.nodes(spaceId), queryFn: () => fetchNodes(spaceId), enabled: !!spaceId })
export const useSprints = (spaceId: string) =>
  useQuery({ queryKey: qk.sprints(spaceId), queryFn: () => api<Sprint[]>(`/spaces/${spaceId}/sprints`), enabled: !!spaceId })
export const useFocuses = () => useQuery({ queryKey: qk.focuses, queryFn: () => api<FocusDto[]>('/focuses').then((list) => list.map(fromFocus)) })
export const useChannels = () => useQuery({ queryKey: qk.channels, queryFn: () => api<ChannelDto[]>('/channels').then((list) => list.map(fromChannel)) })

/** 메시지 한 쪽 (오래된 순). before = 이 메시지 ID보다 오래된 것. hasNext = 더 오래된 쪽이 있다 */
export const fetchMessagePage = (channelId: string, before?: string): Promise<{ messages: Message[]; hasNext: boolean }> =>
  api<MessagePageDto>(`/channels/${channelId}/messages?size=${MESSAGE_PAGE}${before ? `&before=${encodeURIComponent(before)}` : ''}`)
    .then((p) => ({ messages: p.messages.map(fromMessage), hasNext: p.hasNext }))

/** 방의 가장 최근 메시지들. 더 오래된 것은 useChatActions().loadOlder로 앞에 붙인다 */
export function useMessages(channelId: string) {
  const qc = useQueryClient()
  return useQuery({
    queryKey: qk.messages(channelId), enabled: !!channelId,
    queryFn: async () => {
      const page = await fetchMessagePage(channelId)
      qc.setQueryData(qk.hasOlder(channelId), page.hasNext)
      return page.messages
    },
  })
}
/** 내가 속한 방에서 글에 q가 들어간 메시지 (최신순, 기본 20개) */
export const searchMessages = (q: string) =>
  api<MessageDto[]>(`/search/messages?q=${encodeURIComponent(q)}`).then((list) => list.map(fromMessage))

/** 더 오래된 메시지가 남아 있는가 (useMessages가 채운다) */
export const useHasOlder = (channelId: string) =>
  useQuery({ queryKey: qk.hasOlder(channelId), queryFn: () => false, enabled: false }).data ?? false
export const useNodeFiles = (nodeId: string) =>
  useQuery({ queryKey: qk.nodeFiles(nodeId), queryFn: () => api<NodeFileDto[]>(`/nodes/${nodeId}/files`).then((list) => list.map(fromNodeFile)), enabled: !!nodeId })
/** 노드별 첨부 수 { 'NX-104': 2 } (없는 노드는 빠진다) */
export const useFileCounts = (spaceId: string | undefined) =>
  useQuery({ queryKey: qk.fileCounts(spaceId ?? ''), queryFn: () => api<{ nodeId: string; count: number }[]>(`/spaces/${spaceId}/file-counts`).then((list) => Object.fromEntries(list.map((c) => [c.nodeId, c.count]))), enabled: !!spaceId })
export const useNotifications = () => useQuery({ queryKey: qk.notifications, queryFn: () => api<NotificationDto[]>('/notifications').then((list) => list.map(fromNotification)) })
export const useNotificationPreferences = () =>
  useQuery({ queryKey: qk.notificationPreferences, queryFn: () => api<NotificationPreferencesDto>('/me/notification-preferences').then(fromNotificationPreferences) })
