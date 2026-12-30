// 노드 번호 하나로 화면에 필요한 값 모으기 (노드·프로젝트·상태·진행률·스프린트)
import { useAllNodes, useNodes, useSpaces, useSprints, useUsers } from '@/domain/api'
import { ancestorsOf, isDone, progressOf, rootOf, sprintOf, stageOf } from '@/domain/nodeRules'
import { statusColor } from '@/domain/statusColors'

/** 상태 색은 domain/statusColors (스테이지 관리에서 고른 색, 없으면 기본). 예전 경로로 쓰던 곳을 위해 다시 내보낸다 */
export { statusColor }

export function useNodeInfo(nodeId: string | null | undefined) {
  const spaces = useSpaces().data ?? []
  // 노드 ID(서버가 정한 내부 ID)로 어느 스페이스의 노드인지 찾는다. 번호(NX-104)로는 스페이스를 알 수 없다 (스페이스 키가 바뀔 수 있다)
  const all = useAllNodes()
  const found = nodeId ? all.find((n) => n.id === nodeId) : undefined
  const space = found ? spaces.find((p) => p.id === found.spaceId) : undefined
  const nodes = useNodes(space?.id ?? '').data ?? []
  const sprints = useSprints(space?.id ?? '').data ?? []
  const users = useUsers().data ?? []
  const node = nodes.find((n) => n.id === nodeId) ?? found
  if (!node || !space) return { node: undefined, space, nodes, loading: !!nodeId && (!spaces.length || !all.length) } as const
  const status = stageOf(space, node.stageId)
  return {
    node, space, nodes, loading: false,
    status, statusColor: statusColor(space, node.stageId),
    done: isDone(space, node),
    progress: progressOf(nodes, space, node.id),
    sprint: sprintOf(sprints, node),
    root: rootOf(nodes, node.id),
    ancestors: ancestorsOf(nodes, node.id),
    assignee: users.find((u) => u.id === node.assigneeId),
  } as const
}
