// ThreadMark: 노드에 스레드가 있으면 작은 말풍선 아이콘 (안 읽음 = 빨간 점, 종료 = 흐리게). 누르면 스레드 열기
import { MessagesSquare } from 'lucide-react'
import { cx } from '@/design/cx'
import { useChannels } from '@/domain/api'
import { openThread } from '@/shared/openThread'
import s from './node.module.css'
import { useNodeKey } from './useNodeKey'

export function ThreadMark({ nodeId, size = 13 }: { nodeId: string; size?: number }) {
  const key = useNodeKey(nodeId)
  const th = (useChannels().data ?? []).find((c) => c.type === 'thread' && c.nodeId === nodeId)
  if (!th) return null
  const label = `스레드 열기 (${[key, th.closed && '종료됨', th.unread && `안 읽음 ${th.unread}`].filter(Boolean).join(' · ')})`
  return (
    <button type="button" className={cx(s.threadMark, th.closed && s.threadClosed)} aria-label={label} title={label}
      onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); openThread(nodeId) }}>
      <MessagesSquare size={size} />{!!th.unread && <i />}
    </button>
  )
}
