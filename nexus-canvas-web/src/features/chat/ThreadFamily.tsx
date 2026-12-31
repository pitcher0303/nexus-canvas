// ThreadFamilyStrip + ThreadScopeToggle: 상위 › 현재 › 하위 칩(답글 수·안 읽음). 누르면 그 노드 스레드로
import { isSystemMessage } from '@/domain/messages'
import { cx } from '@/design/cx'
import { useChannels, useMessages } from '@/domain/api'
import { childrenOf } from '@/domain/nodeRules'
import { useNodeInfo } from '@/features/node/useNodeInfo'
import { openThread } from '@/shared/openThread'
import s from './chat.module.css'
import { useNodeKey } from '@/features/node/useNodeKey'

export function ThreadFamily({ nodeId, scope, onScope }: { nodeId: string; scope: 'self' | 'family'; onScope: (s: 'self' | 'family') => void }) {
  const info = useNodeInfo(nodeId)
  if (!info.node) return null
  const kids = childrenOf(info.nodes, nodeId)
  if (!info.ancestors.length && !kids.length) return null
  return (
    <div className={s.family}>
      <div className={s.familyStrip}>
        {info.ancestors.map((a) => <span key={a.id}><Chip id={a.id} />›</span>)}
        <Chip id={nodeId} current />
        {kids.length > 0 && <span>›</span>}
        {kids.map((k) => <Chip key={k.id} id={k.id} />)}
      </div>
      <div className={s.scope} role="group" aria-label="스레드 범위">
        <button type="button" aria-pressed={scope === 'self'} onClick={() => onScope('self')}>이 노드만</button>
        <button type="button" aria-pressed={scope === 'family'} onClick={() => onScope('family')}>상위·하위 포함</button>
      </div>
    </div>
  )
}

function Chip({ id, current }: { id: string; current?: boolean }) {
  const th = (useChannels().data ?? []).find((c) => c.type === 'thread' && c.nodeId === id)
  const n = (useMessages(th?.id ?? '').data ?? []).filter((m) => !isSystemMessage(m)).length
  const key = useNodeKey(id)
  return (
    <button type="button" className={cx(s.fChip, current && s.fOn)} disabled={current} onClick={() => openThread(id)}>
      {key}{n > 0 && <small>{n}</small>}{!!th?.unread && <i />}
    </button>
  )
}
