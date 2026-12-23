// API 클라이언트 + TanStack Query 훅. 화면은 fetch를 직접 쓰지 않고 여기 훅만 쓴다
import { useQueries, useQuery, type QueryClient } from '@tanstack/react-query'
import type { Channel, Message, Node, NodeFile, Notification, Project, Sprint, Todo, User } from './types'

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, { headers: { 'Content-Type': 'application/json' }, ...init })
  if (!res.ok) throw new ApiError(res.status, `${init?.method ?? 'GET'} ${path} → ${res.status}`)
  return (await res.json()) as T
}

// Query 키는 한곳에서 관리 (무효화·실시간 갱신 때 같은 키를 쓴다)
export const qk = {
  me: ['me'] as const,
  users: ['users'] as const,
  projects: ['projects'] as const,
  nodes: (projectId: string) => ['projects', projectId, 'nodes'] as const,
  sprints: (projectId: string) => ['projects', projectId, 'sprints'] as const,
  todos: ['todos'] as const,
  channels: ['channels'] as const,
  messages: (channelId: string) => ['channels', channelId, 'messages'] as const,
  notifications: ['notifications'] as const,
  /** 노드 첨부 파일 / 프로젝트의 노드별 첨부 수 */
  nodeFiles: (nodeId: string) => ['nodeFiles', nodeId] as const,
  fileCounts: (projectId: string) => ['fileCounts', projectId] as const,
}

/** 첨부 파일이 바뀌었을 때 (노드에 올리기·떼기, 파일 붙은 메시지 보내기) 노드 첨부 목록·수를 전부 다시 받는다 */
export function refreshNodeFiles(qc: QueryClient) {
  void qc.invalidateQueries({ queryKey: ['nodeFiles'] })
  void qc.invalidateQueries({ queryKey: ['fileCounts'] })
}

/** 쓰기 요청 도우미 */
export async function send<T>(method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  if (method !== 'DELETE') return api<T>(path, { method, body: JSON.stringify(body ?? {}) })
  const res = await fetch(`/api${path}`, { method })
  if (!res.ok) throw new ApiError(res.status, `DELETE ${path} → ${res.status}`)
  return undefined as T
}

/** 모든 프로젝트의 노드를 합쳐서 (노드 번호로 찾기·NodePicker·Todo 연결용) */
export function useAllNodes(): Node[] {
  const projects = useProjects().data ?? []
  return useQueries({
    queries: projects.map((p) => ({ queryKey: qk.nodes(p.id), queryFn: () => api<Node[]>(`/projects/${p.id}/nodes`) })),
    combine: (rs) => rs.flatMap((r) => r.data ?? []),
  })
}

/** 노드 번호 앞부분(키)으로 프로젝트 찾기: 'NX-12' → key 'NX' */
export const projectOfNodeId = (projects: Project[], nodeId: string) => projects.find((p) => p.key === nodeId.split('-')[0])

export const useMe = () => useQuery({ queryKey: qk.me, queryFn: () => api<User>('/me') })
export const useUsers = () => useQuery({ queryKey: qk.users, queryFn: () => api<User[]>('/users') })
export const useProjects = () => useQuery({ queryKey: qk.projects, queryFn: () => api<Project[]>('/projects') })
export const useNodes = (projectId: string) =>
  useQuery({ queryKey: qk.nodes(projectId), queryFn: () => api<Node[]>(`/projects/${projectId}/nodes`), enabled: !!projectId })
export const useSprints = (projectId: string) =>
  useQuery({ queryKey: qk.sprints(projectId), queryFn: () => api<Sprint[]>(`/projects/${projectId}/sprints`), enabled: !!projectId })
export const useTodos = () => useQuery({ queryKey: qk.todos, queryFn: () => api<Todo[]>('/todos') })
export const useChannels = () => useQuery({ queryKey: qk.channels, queryFn: () => api<Channel[]>('/channels') })
export const useMessages = (channelId: string) =>
  useQuery({ queryKey: qk.messages(channelId), queryFn: () => api<Message[]>(`/channels/${channelId}/messages`), enabled: !!channelId })
export const useNodeFiles = (nodeId: string) =>
  useQuery({ queryKey: qk.nodeFiles(nodeId), queryFn: () => api<NodeFile[]>(`/nodes/${nodeId}/files`), enabled: !!nodeId })
/** 노드별 첨부 수 { 'NX-104': 2 } (없는 노드는 빠진다) */
export const useFileCounts = (projectId: string | undefined) =>
  useQuery({ queryKey: qk.fileCounts(projectId ?? ''), queryFn: () => api<Record<string, number>>(`/projects/${projectId}/file-counts`), enabled: !!projectId })
export const useNotifications = () => useQuery({ queryKey: qk.notifications, queryFn: () => api<Notification[]>('/notifications') })
