// 칸반 필터 (docs/nexus-canvas-web/old/react-spec/07-kanban.md KanbanFilterBar). 순수 함수
import { addDays, format } from 'date-fns'
import { rootOf, sprintOf } from '@/domain/nodeRules'
import type { Node, Priority, Sprint, User } from '@/domain/types'
import { hasNoAssignee } from '@/domain/users'

export type DueFilter = 'late' | 'week' | 'none'
export interface KanbanFilter {
  q: string
  assignees: string[]
  priorities: Priority[]
  due: DueFilter | null
  /** 스프린트 ID, 'backlog' = 스프린트 밖 */
  sprint: string | null
  rootId: string | null
  /** 담당자 없는 노드만: 안 정했거나 정해 둔 사람이 퇴사했거나 없다 (맡길 사람을 정하려고). 이름은 예전 그대로 둔다 */
  retired?: boolean
}

export const emptyFilter = (): KanbanFilter => ({ q: '', assignees: [], priorities: [], due: null, sprint: null, rootId: null, retired: false })

export const activeCount = (f: KanbanFilter) =>
  (f.q.trim() ? 1 : 0) + (f.assignees.length ? 1 : 0) + (f.priorities.length ? 1 : 0) + (f.due ? 1 : 0) + (f.sprint ? 1 : 0) + (f.rootId ? 1 : 0) + (f.retired ? 1 : 0)

const iso = (d: Date) => format(d, 'yyyy-MM-dd')

export function matches(n: Node, f: KanbanFilter, ctx: { nodes: Node[]; sprints: Sprint[]; today?: Date; done?: boolean; users?: User[] }): boolean {
  const q = f.q.trim().toLowerCase()
  if (q && !n.key.toLowerCase().includes(q) && !n.title.toLowerCase().includes(q)) return false
  if (f.retired && !hasNoAssignee(ctx.users ?? [], n.assigneeId)) return false
  if (f.assignees.length && !f.assignees.includes(n.assigneeId ?? '')) return false
  if (f.priorities.length && !f.priorities.includes(n.priority)) return false
  if (f.due) {
    const today = iso(ctx.today ?? new Date()), week = iso(addDays(ctx.today ?? new Date(), 7))
    if (f.due === 'none' && n.due) return false
    if (f.due === 'late' && (!n.due || n.due >= today || ctx.done)) return false
    if (f.due === 'week' && (!n.due || n.due < today || n.due > week)) return false
  }
  if (f.sprint) {
    const sp = sprintOf(ctx.sprints, n)
    if (f.sprint === 'backlog' ? !!sp : sp?.id !== f.sprint) return false
  }
  if (f.rootId && rootOf(ctx.nodes, n.id)?.id !== f.rootId) return false
  return true
}

/** 카드로 스크롤하고 깜빡인다 (루트 노드로 이동, 놓은 카드 강조) */
export function scrollToCard(id: string, scroll = true) {
  const el = document.querySelector<HTMLElement>(`[data-card="${id}"]`)
  if (!el) return
  if (scroll) el.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'center' })
  el.animate?.([{ boxShadow: '0 0 0 0 var(--pri-ring)', transform: 'scale(1.03)' }, { boxShadow: '0 0 0 10px transparent', transform: 'none' }], { duration: 700, iterations: scroll ? 2 : 1 })
}

/** 가족 색 6종: 루트 노드 순서대로 돌려 쓴다 */
// 루트 노드 묶음 색. 스테이지 색(domain/statusColors)처럼 채도를 낮춘 색
export const FAMILY_COLORS = ['#7270c4', '#c07595', '#5a9a76', '#c09a4e', '#4a97a8', '#9277bd']
export function familyColor(roots: Node[], rootId: string | undefined) {
  const i = roots.findIndex((r) => r.id === rootId)
  return FAMILY_COLORS[(i < 0 ? 0 : i) % FAMILY_COLORS.length]!
}
