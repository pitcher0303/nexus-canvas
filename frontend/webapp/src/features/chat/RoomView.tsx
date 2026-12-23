// RoomView: RoomHeader(유형 태그·프로젝트·방 안 검색·멤버·⋯) + MessageList + Composer
import { Ellipsis, Paperclip, Search } from 'lucide-react'
import { createElement, useEffect, useState } from 'react'
import { IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import { AvatarStack, Tag } from '@/design/display'
import { SearchInput } from '@/design/inputs'
import { useMe, useMessages, useProjects, useUsers } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import type { Channel, Message } from '@/domain/types'
import { useFileDrop } from '@/features/files/useFileDrop'
import { useUploads } from '@/features/files/useUploads'
import f from '@/features/files/files.module.css'
import { openMenu } from '@/shared/contextMenu'
import { Composer } from './Composer'
import { MessageList } from './MessageList'
import { roomIcon, roomName } from './room'
import { roomMenuItems, useRoomDialogs } from './roomMenu'
import s from './chatPage.module.css'

const TYPE: Record<Channel['type'], string> = { self: '나만 보기', dm: '1:1', group: '그룹', channel: '스페이스 채널', thread: '스레드' }

export function RoomView({ channel, highlight }: { channel: Channel; highlight?: string | null }) {
  const users = useUsers().data ?? []
  const me = useMe().data
  const project = (useProjects().data ?? []).find((p) => p.id === channel.projectId)
  const messages = useMessages(channel.id).data ?? []
  const chat = useChatActions()
  const [q, setQ] = useState<string | null>(null)
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  useEffect(() => { void chat.markRead(channel.id) }, [channel.id, messages.length]) // eslint-disable-line react-hooks/exhaustive-deps
  // 첨부: 대화방 어디에 끌어다 놓아도 입력창 위에 모인다. 방을 바꾸면 비운다
  const up = useUploads()
  const drop = useFileDrop(up.add, channel.type !== 'thread' || !channel.closed)
  const { clear } = up
  useEffect(() => clear(), [channel.id, clear])
  const name = roomName(channel, users, me?.id)
  const shown = q?.trim() ? messages.filter((m) => m.text.toLowerCase().includes(q.trim().toLowerCase())) : messages
  return (
    <section className={cx(s.room, drop.dragging && f.dropping)} aria-label={`${name} 대화`} {...drop.dropProps}>
      {drop.dragging && <div className={f.dropOverlay}><Paperclip size={18} />여기에 놓으면 첨부돼요</div>}
      <header className={s.roomHead}>
        <span className={s.roomIc}>{createElement(roomIcon(channel), { size: 17 })}</span>
        <div className={s.roomTitle}><b>{name}</b><span><Tag>{TYPE[channel.type]}</Tag>{project && <small>{project.key} · {project.name}</small>}</span></div>
        <span style={{ flex: 1 }} />
        {q !== null
          ? <SearchInput autoFocus placeholder="이 대화에서 찾기" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setQ(null) }} aria-label="대화 안 검색" />
          : <IconButton icon={Search} label="이 대화에서 찾기" onClick={() => setQ('')} />}
        {channel.type !== 'self' && (
          <button type="button" className={s.members} aria-label={`멤버 ${channel.members.length}명`} onClick={() => useRoomDialogs.setState({ members: { id: channel.id } })}>
            <AvatarStack users={users.filter((u) => channel.members.includes(u.id))} max={4} size={24} />
          </button>
        )}
        <IconButton icon={Ellipsis} label="대화방 메뉴" onClick={(e) => me && openMenu(e, roomMenuItems(chat, channel, me.id), name)} />
      </header>
      {q?.trim() && <div className={s.searchInfo}>"{q.trim()}" 검색 결과 {shown.length}개 · Esc로 닫기</div>}
      <MessageList messages={shown} room={{ onReply: setReplyTo, highlight, projectId: channel.projectId, threadLinks: channel.type === 'channel' }} />
      <Composer channel={channel} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} uploads={up} onPaste={drop.onPaste}
        onSend={(text, reply, files) => void chat.sendMessage(channel.id, text, { replyTo: reply, files })} />
    </section>
  )
}
