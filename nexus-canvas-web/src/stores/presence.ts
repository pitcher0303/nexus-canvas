// 노드를 누가 옮기거나 편집 중인가 (서버가 node.presence로 알려 준다). 표시만 하고 막지 않는다
import { create } from 'zustand'

export interface NodePresence { userId: string; mode: 'MOVE' | 'EDIT' }
export interface PresenceEvent extends NodePresence { nodeId: string; active: boolean }

interface PresenceState {
  /** 노드 ID → 지금 옮기거나 편집 중인 사람들 */
  byNode: Record<string, NodePresence[]>
  apply: (e: PresenceEvent) => void
  /** 그 노드의 변경이 저장되면(node.changed) 표시를 지워도 된다 */
  clearNodes: (nodeIds: string[]) => void
}

export const usePresenceStore = create<PresenceState>()((set) => ({
  byNode: {},
  apply: (e) => set((s) => {
    const rest = (s.byNode[e.nodeId] ?? []).filter((x) => x.userId !== e.userId)
    return { byNode: { ...s.byNode, [e.nodeId]: e.active ? [...rest, { userId: e.userId, mode: e.mode }] : rest } }
  }),
  clearNodes: (nodeIds) => set((s) => {
    if (!nodeIds.some((id) => s.byNode[id]?.length)) return s
    return { byNode: Object.fromEntries(Object.entries(s.byNode).filter(([id]) => !nodeIds.includes(id))) }
  }),
}))
