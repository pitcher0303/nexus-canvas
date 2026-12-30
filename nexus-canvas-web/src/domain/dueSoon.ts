// 마감 임박: 내가 담당이고 아직 완료되지 않았으며 마감이 오늘부터 days일 안(지난 것 포함)인 노드. 마감이 이른 순
import { addDays, format } from 'date-fns'
import { isDone } from './nodeRules'
import type { Node, Space } from './types'

export const DUE_SOON_DAYS = 3

export function dueSoon(nodes: Node[], spaces: Space[], me: string | undefined, today = new Date(), days = DUE_SOON_DAYS): Node[] {
  if (!me) return []
  const limit = format(addDays(today, days), 'yyyy-MM-dd')
  const live = new Map(spaces.filter((sp) => !sp.archived).map((sp) => [sp.id, sp]))
  return nodes
    .filter((n) => n.assigneeId === me && n.due && n.due <= limit && live.has(n.spaceId) && !isDone(live.get(n.spaceId)!, n))
    .sort((a, b) => a.due!.localeCompare(b.due!) || a.key.localeCompare(b.key))
}
