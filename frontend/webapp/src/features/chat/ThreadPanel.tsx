// ThreadPanel: 노드 스레드. 채팅 옆 패널(side)과 작은 창(window)이 같은 컴포넌트 (docs/react-spec/06-chat.md)
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, Minus, MessageSquareShare, X } from 'lucide-react'
import { useState, type PointerEventHandler } from 'react'
import { Button, IconButton } from '@/design/Button'
import { Avatar, DueLabel } from '@/design/display'
import { Checkbox } from '@/design/inputs'
import { useChannels, useMessages } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import { NodeStatusBadge } from '@/features/node/NodeChip'
import { useNodeActions } from '@/features/node/useNodeActions'
import { useNodeInfo } from '@/features/node/useNodeInfo'
import { openRoom } from '@/shared/openRoom'
import { MessageList } from './MessageList'
import { SimpleComposer } from './SimpleComposer'
import s from './chat.module.css'

export interface ThreadPanelProps { nodeId: string; variant: 'side' | 'window'; onClose?: () => void; onMinimize?: () => void; onHeadPointerDown?: PointerEventHandler; onHeadDoubleClick?: () => void }

export function ThreadPanel({ nodeId, variant, onClose, onMinimize, onHeadPointerDown, onHeadDoubleClick }: ThreadPanelProps) {
  const chat = useChatActions()
  const nodeActions = useNodeActions()
  const info = useNodeInfo(nodeId)
  const threadQ = useQuery({ queryKey: ['thread-channel', nodeId], queryFn: () => chat.ensureThread(nodeId) })
  const channels = useChannels().data ?? []
  const channel = channels.find((c) => c.id === threadQ.data?.id) ?? threadQ.data
  const messages = useMessages(channel?.id ?? '').data ?? []
  const projectChannel = channels.find((c) => c.type === 'channel' && c.projectId === info.project?.id)
  const [alsoTo, setAlsoTo] = useState(false)
  const closed = !!channel?.closed
  return (
    <section className={s.thread} aria-label={`${nodeId} 스레드`}>
      <header className={s.thHead} onPointerDown={onHeadPointerDown} onDoubleClick={onHeadDoubleClick}>
        <div className={s.thTitle}>
          <small>노드 스레드{closed && ' · 종료됨'}</small>
          <span>{nodeId} {info.node?.title}</span>
        </div>
        {projectChannel && <IconButton icon={MessageSquareShare} label="채팅방에서 보기" onClick={() => openRoom(projectChannel.id)} />}
        <IconButton icon={ExternalLink} label="노드 상세" onClick={() => nodeActions.open(nodeId)} />
        {variant === 'window' && onMinimize && <IconButton icon={Minus} label="최소화" onClick={onMinimize} />}
        {onClose && <IconButton icon={X} label="닫기" onClick={onClose} />}
      </header>
      {info.node && (
        <div className={s.thBar}>
          <NodeStatusBadge nodeId={nodeId} />
          {info.assignee && <><Avatar user={info.assignee} size={18} />{info.assignee.name}</>}
          <DueLabel due={info.node.due} done={info.done} />
          <span style={{ flex: 1 }} />
          {channel && <Button size="sm" variant="ghost" onClick={() => void chat.setThreadClosed(channel.id, !closed)}>{closed ? '다시 열기' : '스레드 종료'}</Button>}
        </div>
      )}
      <MessageList messages={messages} compact={variant === 'window'} />
      {closed ? (
        <div className={s.closedBar}>노드가 완료되어 스레드가 종료되었어요.{channel && <Button size="sm" onClick={() => void chat.setThreadClosed(channel.id, false)}>다시 열기</Button>}</div>
      ) : (
        <SimpleComposer placeholder="스레드에 답글 (Enter 전송)" disabled={!channel}
          onSend={(text) => channel && chat.sendMessage(channel.id, text, { alsoTo: alsoTo ? projectChannel?.id : null })}
          extra={projectChannel && <label className={s.also}><Checkbox size="sm" checked={alsoTo} onChange={setAlsoTo} />#{projectChannel.name} 채널에도 보내기</label>} />
      )}
    </section>
  )
}
