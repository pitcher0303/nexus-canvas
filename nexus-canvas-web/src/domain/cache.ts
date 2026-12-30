// 낙관적 갱신 도우미: 규칙으로 계산한 결과를 캐시에 먼저 넣고, 서버 응답으로 맞추고, 실패하면 되돌린다
import type { QueryClient } from '@tanstack/react-query'
import { toast } from '@/design/toast'
import { qk } from './api'
import { merge } from './nodeRules'
import type { Node, Focus } from './types'

/** 바뀐 노드를 프로젝트별 캐시에 합친다 */
export function patchNodes(qc: QueryClient, changed: Node[]) {
  for (const pid of new Set(changed.map((n) => n.spaceId))) {
    const list = changed.filter((n) => n.spaceId === pid)
    qc.setQueryData<Node[]>(qk.nodes(pid), (old) => (old ? merge(old, list) : old))
  }
}

export function patchTodos(qc: QueryClient, changed: Focus[], removedIds: string[] = []) {
  qc.setQueryData<Focus[]>(qk.focuses, (old) => {
    if (!old) return old
    const map = new Map(changed.map((t) => [t.id, t]))
    const next = old.filter((t) => !removedIds.includes(t.id)).map((t) => map.get(t.id) ?? t)
    for (const t of changed) if (!old.some((x) => x.id === t.id)) next.push(t)
    return next
  })
}

/**
 * 낙관적 실행. apply로 캐시를 먼저 바꾸고 request를 보낸다.
 * 실패하면 keys의 캐시를 되돌리고 토스트, 성공하면 onDone(서버 응답).
 */
export async function optimistic<T>(qc: QueryClient, keys: readonly (readonly unknown[])[], apply: () => void, request: () => Promise<T>, onDone?: (res: T) => void): Promise<T | undefined> {
  await Promise.all(keys.map((k) => qc.cancelQueries({ queryKey: k })))
  const snapshot = keys.map((k) => [k, qc.getQueryData(k)] as const)
  apply()
  try {
    const res = await request()
    onDone?.(res)
    return res
  } catch {
    for (const [k, data] of snapshot) qc.setQueryData(k, data)
    toast('저장하지 못했어요. 잠시 뒤 다시 해 주세요', { kind: 'warn' })
    return undefined
  }
}
