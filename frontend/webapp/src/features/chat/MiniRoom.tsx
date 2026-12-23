// MiniRoom: 작은 창의 대화방. 최근 메시지 + 간단 입력창. 머리: 채팅에서 열기 · 최소화 · 닫기
import { Minus, SquareArrowOutUpRight, X } from 'lucide-react'
import { createElement, useEffect, type PointerEventHandler } from 'react'
import { IconButton } from '@/design/Button'
import { useChannels, useMe, useMessages, useUsers } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import { openRoom } from '@/shared/openRoom'
import { MessageList } from './MessageList'
import { roomIcon, roomName } from './room'
import { SimpleComposer } from './SimpleComposer'
import s from './chat.module.css'

interface Props { roomId: string; onClose: () => void; onMinimize: () => void; onHeadPointerDown?: PointerEventHandler; onHeadDoubleClick?: () => void }

export function MiniRoom({ roomId, onClose, onMinimize, onHeadPointerDown, onHeadDoubleClick }: Props) {
  const channel = (useChannels().data ?? []).find((c) => c.id === roomId)
  const users = useUsers().data ?? []
  const me = useMe().data
  const messages = useMessages(roomId).data ?? []
  const chat = useChatActions()
  useEffect(() => { void chat.markRead(roomId) }, [roomId, messages.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const name = roomName(channel, users, me?.id)
  return (
    <section className={s.thread} aria-label={`${name} 대화`}>
      <header className={s.thHead} onPointerDown={onHeadPointerDown} onDoubleClick={onHeadDoubleClick}>
        {createElement(roomIcon(channel), { size: 16 })}
        <div className={s.thTitle}><span>{name}</span></div>
        <IconButton icon={SquareArrowOutUpRight} label="채팅에서 열기" onClick={() => openRoom(roomId)} />
        <IconButton icon={Minus} label="최소화" onClick={onMinimize} />
        <IconButton icon={X} label="닫기" onClick={onClose} />
      </header>
      <MessageList messages={messages.slice(-40)} compact />
      <SimpleComposer onSend={(text, files) => chat.sendMessage(roomId, text, { files })} members={channel?.members} projectId={channel?.projectId} />
    </section>
  )
}
