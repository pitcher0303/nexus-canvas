// NodeCard: 칸반·스프린트 보드 공용 카드 (docs/nexus-canvas-web/old/react-spec/07-kanban.md)
import { ChevronRight, Pin } from 'lucide-react'
import type { CSSProperties, PointerEvent } from 'react'
import { Avatar, PeriodLabel, PriorityTag, ProgressBar } from '@/design/display'
import { cx } from '@/design/cx'
import { useUsers } from '@/domain/api'
import { childrenOf, descendantsOf, isDone, progressOf, rootOf } from '@/domain/nodeRules'
import type { Node, Space } from '@/domain/types'
import { needsNewAssignee, userById } from '@/domain/users'
import { NodeTarget } from '@/features/node/NodeTarget'
import { PresenceLabel } from '@/features/node/PresenceLabel'
import { usePresenceOf } from '@/features/node/usePresenceOf'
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
  space: Space
  nodes: Node[]
  roots: Node[]
  mode: 'root' | 'all'
  highlight: Highlight
  onDragStart: (e: PointerEvent<HTMLElement>, nodeId: string) => void
  onHoverRoot: (rootId: string | null) => void
}

export function NodeCard({ node, space, nodes, roots, mode, highlight, onDragStart, onHoverRoot }: NodeCardProps) {
  const users = useUsers().data ?? []
  const actions = useNodeActions()
  const expanded = useUiStore((st) => !!st.expanded[node.id])
  const setExpanded = useUiStore((st) => st.setExpanded)
  const familyFocus = useUiStore((st) => st.familyFocus)
  const root = rootOf(nodes, node.id)
  const parent = nodes.find((n) => n.id === node.parentId)
  const kids = childrenOf(nodes, node.id)
  const assignee = userById(users, node.assigneeId)
  const reassign = needsNewAssignee(users, node.assigneeId)
  const unassigned = !node.assigneeId || reassign
  const done = isDone(space, node)
  const stripe = mode === 'root' ? statusColor(space, node.stageId) : familyColor(roots, root?.id)
  const isRoot = !node.parentId
  const pinned = familyFocus === root?.id
  const presence = usePresenceOf(node.id)   // 다른 사람이 옮기거나 편집하는 중
  return (
    <div className={cx(s.cardWrap, highlight !== 'none' && s[`hl_${highlight}`])} onMouseEnter={() => onHoverRoot(root?.id ?? null)} onMouseLeave={() => onHoverRoot(null)}>
      <NodeTarget nodeId={node.id} context="card" className={cx(s.card, done && s.done, pinned && s.pinned, presence.length > 0 && s.busy, presence[0]?.mode === 'EDIT' && s.busyEdit)}
        style={{ '--stripe': stripe } as CSSProperties} extra={{ onPointerDown: (e: PointerEvent<HTMLElement>) => onDragStart(e, node.id), 'data-card': node.id }}>
        {mode === 'all' && (
          <button type="button" className={s.family} onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); void actions.toggleFamilyFocus(node.id) }}>
            {isRoot ? `루트 노드 · 하위 ${descendantsOf(nodes, node.id).length}개` : `${root?.key ?? ''} › ${parent?.key ?? ''} ${parent?.title ?? ''}`}
          </button>
        )}
        {mode === 'root' && (
          <button type="button" className={cx(s.pin, pinned && s.pinOn)} aria-label={pinned ? '가족 강조 해제' : '가족 강조 고정'} aria-pressed={pinned}
            onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); void actions.toggleFamilyFocus(node.id) }}><Pin size={13} /></button>
        )}
        <div className={s.cardTop}><b>{node.key}</b><PriorityTag priority={node.priority} />{isRoot && highlight === 'family' && <span className={s.rootTag}>대표</span>}</div>
        <div className={s.cardTitle}>{node.title}</div>
        <PresenceLabel nodeId={node.id} />
        <ProgressBar value={progressOf(nodes, space, node.id)} width={120} />
        {/* 담당자 없음: 안 정했거나 지워진 계정. 퇴사자면 누가 맡았었는지 같이 보인다 */}
        {unassigned && <div className={s.retired} title="담당자를 정해 주세요">{reassign && !assignee.unknown ? `담당자 없음 · ${assignee.name} 퇴사` : '담당자 없음'}</div>}
        <div className={s.cardMeta}>
          {users.length > 0 && node.assigneeId && <Avatar user={assignee} size={20} />}
          <PeriodLabel start={node.start} due={node.due} done={done} />
          <ThreadMark nodeId={node.id} />
          <FileMark nodeId={node.id} spaceId={space.id} />
          <span style={{ flex: 1 }} />
          {mode === 'root' && kids.length > 0 && (
            <button type="button" className={s.expand} aria-expanded={expanded} onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); setExpanded(node.id, !expanded) }}><ChevronRight size={13} />하위 {kids.length}</button>
          )}
        </div>
      </NodeTarget>
      {mode === 'root' && expanded && <SubRows parentId={node.id} nodes={nodes} space={space} onDragStart={onDragStart} depth={0} />}
    </div>
  )
}

/** 루트 노드만 보기에서 펼친 하위 트리. 행마다 NodeTarget(subRow), 끌기 가능 */
function SubRows({ parentId, nodes, space, onDragStart, depth }: { parentId: string; nodes: Node[]; space: Space; onDragStart: NodeCardProps['onDragStart']; depth: number }) {
  const st = (n: Node) => space.stages.find((x) => x.id === n.stageId)
  const users = useUsers().data ?? []
  return (
    <div className={s.subs}>
      {childrenOf(nodes, parentId).map((k) => (
        <div key={k.id}>
          <NodeTarget nodeId={k.id} context="subRow" className={cx(s.subRow, isDone(space, k) && s.done)} style={{ paddingLeft: 8 + depth * 14 }}
            extra={{ onPointerDown: (e: PointerEvent<HTMLElement>) => onDragStart(e, k.id), 'data-card': k.id }}>
            <span className={s.dot} style={{ background: statusColor(space, k.stageId) }} title={st(k)?.name} />
            <b>{k.key}</b><span className={s.subTitle}>{k.title}</span>
            {/* 하위는 루트 카드 안에 있어 컬럼으로 스테이지를 알 수 없다. 이름을 글자로 보인다 */}
            <span className={s.subStage} style={{ '--c': statusColor(space, k.stageId) } as CSSProperties}>{st(k)?.name}</span>
            {/* 담당자별로 묶어 볼 때도 하위는 루트의 줄에 있으니 담당자를 아바타로 보인다 */}
            {users.length > 0 && k.assigneeId && <Avatar user={userById(users, k.assigneeId)} size={16} />}
          </NodeTarget>
          {childrenOf(nodes, k.id).length > 0 && <SubRows parentId={k.id} nodes={nodes} space={space} onDragStart={onDragStart} depth={depth + 1} />}
        </div>
      ))}
    </div>
  )
}
