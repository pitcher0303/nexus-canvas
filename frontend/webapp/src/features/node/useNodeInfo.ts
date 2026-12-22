// 노드 번호 하나로 화면에 필요한 값 모으기 (노드·프로젝트·상태·진행률·스프린트)
import { projectOfNodeId, useNodes, useProjects, useSprints, useUsers } from '@/domain/api'
import { ancestorsOf, isDone, progressOf, rootOf, sprintOf, statusOf } from '@/domain/nodeRules'
import type { Project } from '@/domain/types'

/** 상태 색: 완료 = 초록, 첫 상태 = 회색, 나머지는 순서대로 */
const PALETTE = ['#5b5bf0', '#d97706', '#0891b2', '#db2777', '#7c3aed']
export function statusColor(project: Project | undefined, statusId: string) {
  if (!project) return '#8389a3'
  const i = project.statuses.findIndex((s) => s.id === statusId)
  const st = project.statuses[i]
  if (st?.done) return '#16a34a'
  if (i <= 0) return '#8389a3'
  return PALETTE[(i - 1) % PALETTE.length]!
}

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
