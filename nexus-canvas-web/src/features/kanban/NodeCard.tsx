// NodeCard: 칸반·스프린트 보드 공용 카드 (docs/nexus-canvas-web/old/react-spec/07-kanban.md)
import { ChevronRight, Pin } from 'lucide-react'
import type { CSSProperties, PointerEvent } from 'react'
import { Avatar, PeriodLabel, PriorityTag, ProgressBar } from '@/design/display'
import { cx } from '@/design/cx'
import { useUsers } from '@/domain/api'
import { childrenOf, descendantsOf, isDone, progressOf, rootOf } from '@/domain/nodeRules'
import type { Node, Project } from '@/domain/types'
import { NodeTarget } from '@/features/node/NodeTarget'
import { FileMark } from '@/features/node/FileMark'
import { ThreadMark } from '@/features/node/ThreadMark'
import { useNodeActions } from '@/features/node/useNodeActions'
import { statusColor } from '@/features/node/useNodeInfo'
import { useUiStore } from '@/stores/ui'
import { familyColor } from './kanbanFilter'
import s from './kanban.module.css'

export type Highlight = 'none' | 'family' | 'focusDim' | 'dim'

export interface NodeCardProps {
  node: Node
  project: Project
  nodes: Node[]
  roots: Node[]
  mode: 'root' | 'all'
  highlight: Highlight
  onDragStart: (e: PointerEvent<HTMLElement>, nodeId: string) => void
  onHoverRoot: (rootId: string | null) => void
}

export function NodeCard({ node, project, nodes, roots, mode, highlight, onDragStart, onHoverRoot }: NodeCardProps) {
  const users = useUsers().data ?? []
  const actions = useNodeActions()
  const expanded = useUiStore((st) => !!st.expanded[node.id])
  const setExpanded = useUiStore((st) => st.setExpanded)
  const familyFocus = useUiStore((st) => st.familyFocus)
  const root = rootOf(nodes, node.id)
  const parent = nodes.find((n) => n.id === node.parentId)
  const kids = childrenOf(nodes, node.id)
  const assignee = users.find((u) => u.id === node.assigneeId)
  const done = isDone(project, node)
  const stripe = mode === 'root' ? statusColor(project, node.statusId) : familyColor(roots, root?.id)
  const isRoot = !node.parentId
  const pinned = familyFocus === root?.id
  return (
    <div className={cx(s.cardWrap, highlight !== 'none' && s[`hl_${highlight}`])} onMouseEnter={() => onHoverRoot(root?.id ?? null)} onMouseLeave={() => onHoverRoot(null)}>
      <NodeTarget nodeId={node.id} context="card" className={cx(s.card, done && s.done, pinned && s.pinned)}
        style={{ '--stripe': stripe } as CSSProperties} extra={{ onPointerDown: (e: PointerEvent<HTMLElement>) => onDragStart(e, node.id), 'data-card': node.id }}>
        {mode === 'all' && (
          <button type="button" className={s.family} onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); void actions.toggleFamilyFocus(node.id) }}>
            {isRoot ? `루트 노드 · 하위 ${descendantsOf(nodes, node.id).length}개` : `${root?.id} › ${parent?.id} ${parent?.title ?? ''}`}
          </button>
        )}
        {mode === 'root' && (
          <button type="button" className={cx(s.pin, pinned && s.pinOn)} aria-label={pinned ? '가족 강조 해제' : '가족 강조 고정'} aria-pressed={pinned}
            onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); void actions.toggleFamilyFocus(node.id) }}><Pin size={13} /></button>
        )}
        <div className={s.cardTop}><b>{node.id}</b><PriorityTag priority={node.priority} />{isRoot && highlight === 'family' && <span className={s.rootTag}>대표</span>}</div>
        <div className={s.cardTitle}>{node.title}</div>
        <ProgressBar value={progressOf(nodes, project, node.id)} width={120} />
        <div className={s.cardMeta}>
          {assignee && <Avatar user={assignee} size={20} />}
          <PeriodLabel start={node.start} due={node.due} done={done} />
          <ThreadMark nodeId={node.id} />
          <FileMark nodeId={node.id} projectId={project.id} />
          <span style={{ flex: 1 }} />
          {mode === 'root' && kids.length > 0 && (
            <button type="button" className={s.expand} aria-expanded={expanded} onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); setExpanded(node.id, !expanded) }}><ChevronRight size={13} />하위 {kids.length}</button>
          )}
        </div>
      </NodeTarget>
      {mode === 'root' && expanded && <SubRows parentId={node.id} nodes={nodes} project={project} onDragStart={onDragStart} depth={0} />}
    </div>
  )
}

/** 루트 노드만 보기에서 펼친 하위 트리. 행마다 NodeTarget(subRow), 끌기 가능 */
function SubRows({ parentId, nodes, project, onDragStart, depth }: { parentId: string; nodes: Node[]; project: Project; onDragStart: NodeCardProps['onDragStart']; depth: number }) {
  const st = (n: Node) => project.statuses.find((x) => x.id === n.statusId)
  return (
    <div className={s.subs}>
      {childrenOf(nodes, parentId).map((k) => (
        <div key={k.id}>
          <NodeTarget nodeId={k.id} context="subRow" className={cx(s.subRow, isDone(project, k) && s.done)} style={{ paddingLeft: 8 + depth * 14 }}
            extra={{ onPointerDown: (e: PointerEvent<HTMLElement>) => onDragStart(e, k.id), 'data-card': k.id }}>
            <span className={s.dot} style={{ background: statusColor(project, k.statusId) }} title={st(k)?.name} />
            <b>{k.id}</b><span className={s.subTitle}>{k.title}</span>
          </NodeTarget>
          {childrenOf(nodes, k.id).length > 0 && <SubRows parentId={k.id} nodes={nodes} project={project} onDragStart={onDragStart} depth={depth + 1} />}
        </div>
      ))}
    </div>
  )
}
