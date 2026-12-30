// NodeRow: 목록용 한 줄 (목업 row-link). 상태 점 · 번호 · 제목 · 상태 배지 · 마감 · 담당자
import type { CSSProperties } from 'react'
import { Avatar, DueLabel, StatusBadge } from '@/design/display'
import { cx } from '@/design/cx'
import { FileMark } from './FileMark'
import { NodeTarget } from './NodeTarget'
import { ThreadMark } from './ThreadMark'
import { useNodeInfo } from './useNodeInfo'
import s from './node.module.css'

export function NodeRow({ nodeId, showOwner = true }: { nodeId: string; showOwner?: boolean }) {
  const info = useNodeInfo(nodeId)
  if (!info.node) return null
  return (
    <NodeTarget nodeId={nodeId} context="list" className={cx(s.link, info.done && s.linkDone)} style={{ '--c': info.statusColor } as CSSProperties}>
      <b className={s.linkId}>{info.node.key}</b>
      <span className={s.linkTitle}>{info.node.title}</span>
      {/* 오른쪽 정보는 한 묶음. 줄이 모자라면 묶음째 다음 줄 오른쪽으로 내려가고, 담당자 아이콘이 밖으로 밀려나지 않는다 */}
      <span className={s.linkMeta}>
        <ThreadMark nodeId={nodeId} />
        <FileMark nodeId={nodeId} spaceId={info.space?.id} />
        <StatusBadge name={info.status?.name ?? info.node.stageId} color={info.statusColor} />
        <DueLabel due={info.node.due} done={info.done} />
        {showOwner && info.assignee && <Avatar user={info.assignee} size={20} />}
      </span>
    </NodeTarget>
  )
}
