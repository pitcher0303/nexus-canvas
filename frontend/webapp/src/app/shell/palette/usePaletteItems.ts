// 검색 결과 만들기. 노드·Todo·대화방·사람은 캐시에서, 메시지는 서버 검색 API
import { useQuery } from '@tanstack/react-query'
import { ChartGantt, CalendarDays, Check, CircleCheck, ExternalLink, Folder, Hash, House, LayoutTemplate, ListPlus, MessageSquare, MessagesSquare, PanelLeft, Pin, Plus, SquareKanban, Bell, CalendarArrowUp, type LucideIcon, User } from 'lucide-react'
import { useNavigate } from 'react-router'
import { api, useAllNodes, useChannels, useMe, useProjects, useTodos, useUsers } from '@/domain/api'
import { projectColor } from '@/domain/projectColor'
import type { Message } from '@/domain/types'
import { statusColor } from '@/features/node/useNodeInfo'
import { roomIcon, roomName } from '@/features/chat/room'
import { useNodeActions } from '@/features/node/useNodeActions'
import { todoDateText } from '@/features/todo/todoMenu'
import { todayIso, useTodoActions } from '@/features/todo/useTodoActions'
import type { MenuItem } from '@/shared/contextMenu'
import { openRoom } from '@/shared/openRoom'
import { toast } from '@/design/toast'
import { tagText } from '@/design/userTags'
import { parseQuery } from '@/stores/palette'
import { useUiStore } from '@/stores/ui'

export interface PaletteItem {
  kind: 'node' | 'room' | 'person' | 'message' | 'todo' | 'command'
  id: string
  icon: LucideIcon
  label: string
  sub?: string
  /** 노드 번호처럼 라벨 앞에 붙는 고정폭 글자 */
  code?: string
  /** 상태 색 점 */
  dot?: string
  /** 프로젝트 태그 */
  tag?: { text: string; color: string }
  /** 사람 아바타(아이콘 대신 그린다) */
  avatar?: { name: string; color: string }
  /** 오른쪽 아바타(담당자 등) */
  owner?: { name: string; color: string }
  /** 안 읽은 수 */
  count?: number
  /** Todo 체크 상자 (true = 완료) */
  check?: boolean
  primary: () => void
  actions?: MenuItem[]
}

const GROUP: Record<PaletteItem['kind'], string> = { node: '노드', room: '대화방', person: '사람', message: '메시지', todo: 'Todo', command: '명령' }
export const groupName = (k: PaletteItem['kind']) => GROUP[k]

const has = (q: string, ...texts: (string | undefined)[]) => !q || texts.some((t) => t?.toLowerCase().includes(q.toLowerCase()))

export function usePaletteItems(query: string): PaletteItem[] {
  const [scope, q] = parseQuery(query)
  const navigate = useNavigate()
  const nodes = useAllNodes()
  const projects = useProjects().data ?? []
  const channels = useChannels().data ?? []
  const users = useUsers().data ?? []
  const todos = useTodos().data ?? []
  const me = useMe().data
  const na = useNodeActions()
  const ta = useTodoActions()
  const ui = useUiStore.getState
  const searchMsgs = (scope === '$' || scope === '') && q.length >= 2
  const msgs = useQuery({ queryKey: ['search', 'messages', q], queryFn: () => api<Message[]>(`/search/messages?q=${encodeURIComponent(q)}`), enabled: searchMsgs }).data ?? []
  const limit = scope ? 30 : 5
  const want = (s: string) => !scope || scope === s
  const projTag = (pid: string) => {
    const p = projects.find((x) => x.id === pid)
    return p ? { text: p.key, color: projectColor(projects, pid) } : undefined
  }

  const nodeItems: PaletteItem[] = !want('#') ? [] : nodes.filter((n) => has(q, n.id, n.title)).slice(0, limit).map((n) => ({
    kind: 'node', id: n.id, icon: Hash, label: n.title, code: n.id,
    dot: statusColor(projects.find((p) => p.id === n.projectId), n.statusId),
    tag: projTag(n.projectId), owner: users.find((u) => u.id === n.assigneeId),
    primary: () => na.open(n.id),
    actions: [
      { icon: ExternalLink, label: '상세', run: () => na.open(n.id) },
      { icon: MessagesSquare, label: '스레드 작은 창', run: () => na.openThread(n.id) },
      { icon: ListPlus, label: 'Todo로 추가', run: () => na.addTodo(n.id, n.title) },
      { icon: Pin, label: '칸반에서 가족 강조해 보기', run: () => { ui().setProject(n.projectId); void na.toggleFamilyFocus(n.id); navigate('/kanban') } },
      { icon: LayoutTemplate, label: '노드 화면', run: () => navigate(`/nodes/${n.id}`) },
    ],
  }))
  const roomItems: PaletteItem[] = !want('@') ? [] : channels.filter((c) => c.type !== 'thread' && has(q, roomName(c, users, me?.id))).slice(0, limit).map((c) => ({
    kind: 'room', id: c.id, icon: roomIcon(c), label: roomName(c, users, me?.id),
    tag: c.projectId ? projTag(c.projectId) : undefined, count: c.unread || undefined,
    avatar: c.type === 'dm' ? users.find((u) => u.id !== me?.id && c.members.includes(u.id)) : undefined,
    primary: () => openRoom(c.id, { mini: true }),
    actions: [
      { icon: MessageSquare, label: '작은 창으로 열기', run: () => openRoom(c.id, { mini: true }) },
      { icon: ExternalLink, label: '채팅에서 열기', run: () => openRoom(c.id) },
    ],
  }))
  const dmOf = (uid: string) => channels.find((c) => c.type === 'dm' && c.members.includes(uid))
  const personItems: PaletteItem[] = !want('@') ? [] : users.filter((u) => u.id !== me?.id && has(q, u.name, u.loginId, ...(u.tags ?? []))).slice(0, limit).map((u) => ({
    kind: 'person', id: u.id, icon: User, label: u.name, sub: [tagText(u), u.loginId].filter(Boolean).join(' · '), avatar: u, count: dmOf(u.id)?.unread || undefined,
    primary: () => { const dm = dmOf(u.id); if (dm) openRoom(dm.id, { mini: true }); else toast(`${u.name}님과의 1:1 대화는 채팅 화면에서 만들 수 있어요`) },
  }))
  const msgItems: PaletteItem[] = !searchMsgs ? [] : msgs.slice(0, limit).map((m) => {
    const c = channels.find((x) => x.id === m.channelId)
    return {
      kind: 'message', id: m.id, icon: MessageSquare, label: m.text.replace(/\s+/g, ' ').slice(0, 80),
      avatar: users.find((u) => u.id === m.userId),
      sub: `${roomName(c, users, me?.id)} · ${users.find((u) => u.id === m.userId)?.name ?? ''}`,
      primary: () => openRoom(m.channelId, { mini: true }),
      actions: [
        { icon: MessageSquare, label: '작은 창에서 보기', run: () => openRoom(m.channelId, { mini: true }) },
        { icon: ExternalLink, label: '채팅에서 원글 보기', run: () => navigate(`/chat/${m.channelId}?m=${m.id}`) },
      ],
    }
  })
  const todoItems: PaletteItem[] = !want('!') ? [] : todos.filter((t) => has(q, t.title)).slice(0, limit).map((t) => ({
    kind: 'todo', id: t.id, icon: CircleCheck, label: t.title, sub: todoDateText(t), check: t.done,
    primary: () => ta.open(t.id),
    actions: [
      { icon: Check, label: t.done ? '완료 되돌리기' : '완료', run: () => void ta.toggleDone(t.id) },
      { icon: CalendarArrowUp, label: '오늘로 옮기기', run: () => void ta.moveTo(t.id, todayIso()) },
    ],
  }))
  const go = (path: string) => () => navigate(path)
  // [이름, 아이콘, 실행, 옛 이름(검색만)]. 메뉴 이름을 바꿔도 옛 이름으로 찾을 수 있게 둔다
  const commands: [string, LucideIcon, () => void, string?][] = [
    ['새 노드', Plus, () => na.addRoot()], ['새 Todo', ListPlus, () => ta.openQuickAdd()],
    ['허브로', House, go('/'), '홈'], ['채팅', MessageSquare, go('/chat')], ['노드 보드', SquareKanban, go('/kanban'), '칸반'],
    ['포커스 · 캘린더', CalendarDays, go('/calendar'), 'Todo'], ['타임라인', ChartGantt, go('/schedule'), '일정관리 간트 스프린트'], ['스페이스', Folder, go('/projects'), '프로젝트'], ['알림', Bell, go('/notifications')],
    ['밀린 할 일 오늘로', CalendarArrowUp, () => void ta.moveOverdueToToday()], ['사이드바 접기/펼치기', PanelLeft, () => ui().toggleNav()],
    ...projects.map((p): [string, LucideIcon, () => void, string] => [`스페이스 전환: ${p.key} · ${p.name}`, Folder, () => ui().setProject(p.id), '프로젝트 전환']),
  ]
  const cmdItems: PaletteItem[] = !want('>') ? [] : commands.filter(([l, , , old]) => has(q, l, old ?? '')).slice(0, scope ? 40 : 5)
    .map(([label, icon, run]) => ({ kind: 'command', id: label, icon, label, primary: run }))

  return [...nodeItems, ...roomItems, ...personItems, ...msgItems, ...todoItems, ...cmdItems]
}
