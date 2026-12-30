// 노드 번호 하나로 화면에 필요한 값 모으기 (노드·프로젝트·상태·진행률·스프린트)
import { spaceOfNodeId, useNodes, useSpaces, useSprints, useUsers } from '@/domain/api'
import { ancestorsOf, isDone, progressOf, rootOf, sprintOf, stageOf } from '@/domain/nodeRules'
import { statusColor } from '@/domain/statusColors'

/** 상태 색은 domain/statusColors (스테이지 관리에서 고른 색, 없으면 기본). 예전 경로로 쓰던 곳을 위해 다시 내보낸다 */
export { statusColor }

export function useNodeInfo(nodeId: string | null | undefined) {
  const spaces = useSpaces().data ?? []
  const space = nodeId ? spaceOfNodeId(spaces, nodeId) : undefined
  const nodes = useNodes(space?.id ?? '').data ?? []
  const sprints = useSprints(space?.id ?? '').data ?? []
  const users = useUsers().data ?? []
  const node = nodes.find((n) => n.id === nodeId)
  if (!node || !space) return { node: undefined, space, nodes, loading: !!nodeId && !nodes.length } as const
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
