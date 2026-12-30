// 이 노드를 지금 옮기거나 편집하는 다른 사람들 (편집 중이 앞). 내 것은 빼고 돌려준다
import { useMe } from '@/domain/api'
import { usePresenceStore, type NodePresence } from '@/stores/presence'

const EMPTY: NodePresence[] = []

export function usePresenceOf(nodeId: string): NodePresence[] {
  const me = useMe().data?.id
  const list = usePresenceStore((st) => st.byNode[nodeId] ?? EMPTY)
  if (!list.length) return EMPTY
  return list.filter((p) => p.userId !== me).sort((a, b) => (a.mode === b.mode ? 0 : a.mode === 'EDIT' ? -1 : 1))
}
