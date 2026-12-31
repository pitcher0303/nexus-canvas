// 노드 ID(내부 ID) → 화면에 보이는 번호(NX-104). ID는 화면에 내보내지 않는다
import { useCallback } from 'react'
import { useAllNodes } from '@/domain/api'

export function useNodeKeyOf() {
  const nodes = useAllNodes()
  return useCallback((id: string | null | undefined) => nodes.find((n) => n.id === id)?.key ?? '노드', [nodes])
}

export const useNodeKey = (id: string | null | undefined) => useNodeKeyOf()(id)
