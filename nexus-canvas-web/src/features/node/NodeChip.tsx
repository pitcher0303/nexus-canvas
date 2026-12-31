// NodeChip (상태 색 테두리 + 번호 + 제목), NodeStatusBadge (노드 번호로 그리는 상태 배지)
import type { CSSProperties } from 'react'
import { StatusBadge } from '@/design/display'
import { cx } from '@/design/cx'
import { NodeTarget } from './NodeTarget'
import { useNodeInfo } from './useNodeInfo'
import s from './node.module.css'
import { useNodeKey } from './useNodeKey'

export function NodeChip({ nodeId, showTitle = true, onPrimary }: { nodeId: string; showTitle?: boolean; onPrimary?: () => void }) {
  const info = useNodeInfo(nodeId)
  const key = useNodeKey(nodeId)
  return (
    <NodeTarget nodeId={nodeId} context="chip" as="span" onPrimary={onPrimary}
      className={cx(s.chip, info.done && s.chipDone)} style={{ '--c': info.node ? info.statusColor : '#c5c9d8' } as CSSProperties}>
      <b>{key}</b>{showTitle && <span className={s.chipTitle}>{info.node?.title ?? (info.loading ? '…' : '없는 노드')}</span>}
    </NodeTarget>
  )
}

export function NodeStatusBadge({ nodeId }: { nodeId: string }) {
  const info = useNodeInfo(nodeId)
  if (!info.node) return null
  return <StatusBadge name={info.status?.name ?? info.node.stageId} color={info.statusColor} />
}
