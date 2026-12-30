// API 클라이언트 + TanStack Query 훅. 화면은 fetch를 직접 쓰지 않고 여기 훅만 쓴다
import { useQueries, useQuery, type QueryClient } from '@tanstack/react-query'
import type { Channel, Message, Node, NodeFile, Notification, Space, Sprint, Focus } from './types'
import { fromSpace, fromUser, type SpaceDto, type UserDto } from './wire'

/** message = 서버가 준 사람이 읽을 문장(`{ "message": "…" }`). 없으면 `GET /x → 404` 꼴 */
export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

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
  sprints: (spaceId: string) => ['spaces', spaceId, 'sprints'] as const,
  focuses: ['focuses'] as const,
  channels: ['channels'] as const,
  messages: (channelId: string) => ['channels', channelId, 'messages'] as const,
  notifications: ['notifications'] as const,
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
    queries: spaces.map((p) => ({ queryKey: qk.nodes(p.id), queryFn: () => api<Node[]>(`/spaces/${p.id}/nodes`) })),
    combine: (rs) => rs.flatMap((r) => r.data ?? []),
  })
}

/** 노드 번호 앞부분(키)으로 프로젝트 찾기: 'NX-12' → key 'NX' */
export const spaceOfNodeId = (spaces: Space[], nodeId: string) => spaces.find((p) => p.key === nodeId.split('-')[0])

export const useMe = () => useQuery({ queryKey: qk.me, queryFn: () => api<UserDto>('/me').then(fromUser) })
export const useUsers = () => useQuery({ queryKey: qk.users, queryFn: () => api<UserDto[]>('/users').then((list) => list.map(fromUser)) })
export const useSpaces = () => useQuery({ queryKey: qk.spaces, queryFn: () => api<SpaceDto[]>('/spaces').then((list) => list.map(fromSpace)) })
export const useNodes = (spaceId: string) =>
  useQuery({ queryKey: qk.nodes(spaceId), queryFn: () => api<Node[]>(`/spaces/${spaceId}/nodes`), enabled: !!spaceId })
export const useSprints = (spaceId: string) =>
  useQuery({ queryKey: qk.sprints(spaceId), queryFn: () => api<Sprint[]>(`/spaces/${spaceId}/sprints`), enabled: !!spaceId })
export const useFocuses = () => useQuery({ queryKey: qk.focuses, queryFn: () => api<Focus[]>('/focuses') })
export const useChannels = () => useQuery({ queryKey: qk.channels, queryFn: () => api<Channel[]>('/channels') })
export const useMessages = (channelId: string) =>
  useQuery({ queryKey: qk.messages(channelId), queryFn: () => api<Message[]>(`/channels/${channelId}/messages`), enabled: !!channelId })
export const useNodeFiles = (nodeId: string) =>
  useQuery({ queryKey: qk.nodeFiles(nodeId), queryFn: () => api<NodeFile[]>(`/nodes/${nodeId}/files`), enabled: !!nodeId })
/** 노드별 첨부 수 { 'NX-104': 2 } (없는 노드는 빠진다) */
export const useFileCounts = (spaceId: string | undefined) =>
  useQuery({ queryKey: qk.fileCounts(spaceId ?? ''), queryFn: () => api<Record<string, number>>(`/spaces/${spaceId}/file-counts`), enabled: !!spaceId })
export const useNotifications = () => useQuery({ queryKey: qk.notifications, queryFn: () => api<Notification[]>('/notifications') })
