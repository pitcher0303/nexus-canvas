// ThreadLink: 노드를 처음 언급한 메시지 아래 "NX-104 스레드 · 답글 N · 마지막 시각". 누르면 스레드 열기
import { isSystemMessage } from '@/domain/messages'
import { format, parseISO } from 'date-fns'
import { MessagesSquare } from 'lucide-react'
import { useChannels, useMessages } from '@/domain/api'
import { openThread } from '@/shared/openThread'
import s from './chat.module.css'
import { useNodeKey } from '@/features/node/useNodeKey'

export function ThreadLink({ nodeId }: { nodeId: string }) {
  const th = (useChannels().data ?? []).find((c) => c.type === 'thread' && c.nodeId === nodeId)
  const replies = (useMessages(th?.id ?? '').data ?? []).filter((m) => !isSystemMessage(m))
  const last = replies.at(-1)
  const key = useNodeKey(nodeId)
  return (
    <button type="button" className={s.threadLink} onClick={() => openThread(nodeId)}>
      <MessagesSquare size={13} /><b>{key} 스레드</b>
      <span>{replies.length ? `답글 ${replies.length}${last ? ` · ${format(parseISO(last.at), 'HH:mm')}` : ''}` : '스레드 시작하기'}</span>
      {!!th?.unread && <i>{th.unread}</i>}
    </button>
  )
}
