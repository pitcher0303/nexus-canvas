// 노드 번호 하나로 화면에 필요한 값 모으기 (노드·프로젝트·상태·진행률·스프린트)
import { projectOfNodeId, useNodes, useProjects, useSprints, useUsers } from '@/domain/api'
import { ancestorsOf, isDone, progressOf, rootOf, sprintOf, statusOf } from '@/domain/nodeRules'
import { statusColor } from '@/domain/statusColors'

/** 상태 색은 domain/statusColors (스테이지 관리에서 고른 색, 없으면 기본). 예전 경로로 쓰던 곳을 위해 다시 내보낸다 */
export { statusColor }

export function useNodeInfo(nodeId: string | null | undefined) {
  const projects = useProjects().data ?? []
  const project = nodeId ? projectOfNodeId(projects, nodeId) : undefined
  const nodes = useNodes(project?.id ?? '').data ?? []
  const sprints = useSprints(project?.id ?? '').data ?? []
  const users = useUsers().data ?? []
  const node = nodes.find((n) => n.id === nodeId)
  if (!node || !project) return { node: undefined, project, nodes, loading: !!nodeId && !nodes.length } as const
  const status = statusOf(project, node.statusId)
  return {
    node, project, nodes, loading: false,
    status, statusColor: statusColor(project, node.statusId),
    done: isDone(project, node),
    progress: progressOf(nodes, project, node.id),
    sprint: sprintOf(sprints, node),
    root: rootOf(nodes, node.id),
    ancestors: ancestorsOf(nodes, node.id),
    assignee: users.find((u) => u.id === node.assigneeId),
  } as const
}
