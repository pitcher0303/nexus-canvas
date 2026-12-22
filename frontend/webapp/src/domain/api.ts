// API 클라이언트 + TanStack Query 훅. 화면은 fetch를 직접 쓰지 않고 여기 훅만 쓴다
import { useQuery } from '@tanstack/react-query'
import type { Channel, Message, Node, Notification, Project, Sprint, Todo, User } from './types'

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
}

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
export const useNotifications = () => useQuery({ queryKey: qk.notifications, queryFn: () => api<Notification[]>('/notifications') })
