// 가족 트리: 루트 노드부터 하위 전체. 행 = NodeTarget(tree). 현재 노드 강조, 접기·펼치기, 행마다 진행률
import { ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import { ProgressBar, StatusBadge } from '@/design/display'
import { childrenOf, isDone, progressOf } from '@/domain/nodeRules'
import type { Node, Project } from '@/domain/types'
import { NodeTarget } from './NodeTarget'
import { ThreadMark } from './ThreadMark'
import { useNodeActions } from './useNodeActions'
import { statusColor } from './useNodeInfo'
import s from './node.module.css'

interface TreeProps { rootId: string; currentId?: string; nodes: Node[]; project: Project }

export function NodeTree(props: TreeProps) {
  const root = props.nodes.find((n) => n.id === props.rootId)
  if (!root) return null
  return <ul className={s.tree}><Branch {...props} node={root} /></ul>
}

function Branch({ node, currentId, nodes, project, rootId }: TreeProps & { node: Node }) {
  const [open, setOpen] = useState(true)
  const actions = useNodeActions()
  const kids = childrenOf(nodes, node.id)
  const st = project.statuses.find((x) => x.id === node.statusId)
  return (
    <li>
      <NodeTarget nodeId={node.id} context="tree" className={cx(s.row, node.id === currentId && s.current, isDone(project, node) && s.rowDone)}>
        {kids.length
          ? <button type="button" className={s.tog} aria-expanded={open} aria-label={open ? '접기' : '펼치기'}
              onClick={(e) => { e.stopPropagation(); setOpen(!open) }}><ChevronRight size={14} /></button>
          : <span className={s.togSpace} />}
        <b>{node.id}</b><span className={s.rowTitle}>{node.title}</span><ThreadMark nodeId={node.id} size={12} />
        <ProgressBar value={progressOf(nodes, project, node.id)} width={48} />
        <StatusBadge name={st?.name ?? node.statusId} color={statusColor(project, node.statusId)} />
        <span onClick={(e) => e.stopPropagation()}><IconButton icon={Plus} size="sm" label="하위 노드 추가" onClick={() => actions.addChild(node.id)} /></span>
      </NodeTarget>
      {open && kids.length > 0 && (
        <ul className={s.tree}>{kids.map((k) => <Branch key={k.id} node={k} currentId={currentId} nodes={nodes} project={project} rootId={rootId} />)}</ul>
      )}
    </li>
  )
}
