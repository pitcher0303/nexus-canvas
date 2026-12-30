// MessageShareDialog: 메시지(다른 사람 것 포함)를 다른 대화방(채널·1:1·그룹·나와의 대화·열린 스레드)에 공유. 원글은 그대로
import { createElement, useState } from 'react'
import { Button } from '@/design/Button'
import { cx } from '@/design/cx'
import { SearchInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { toast } from '@/design/toast'
import { useChannels, useMe, useUsers } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import type { Message } from '@/domain/types'
import { mdPlain } from '@/shared/renderMarkdown'
import { openRoom } from '@/shared/openRoom'
import { roomIcon, roomName } from './room'
import s from './chatPage.module.css'
import { useNodeKeyOf } from '@/features/node/useNodeKey'

export function MessageShareDialog({ message: m, onClose }: { message: Message; onClose: () => void }) {
  const channels = useChannels().data ?? []
  const users = useUsers().data ?? []
  const me = useMe().data
  const chat = useChatActions()
  const [q, setQ] = useState('')
  const [to, setTo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const keyOf = useNodeKeyOf()
  const label = (c: (typeof channels)[number]) => (c.type === 'thread' ? `${keyOf(c.nodeId)} 스레드` : roomName(c, users, me?.id))
  const rooms = channels.filter((c) => c.id !== m.channelId && !c.hidden && !(c.type === 'thread' && c.closed) && (!me || c.members.includes(me.id)))
    .filter((c) => !q.trim() || label(c).toLowerCase().includes(q.trim().toLowerCase()))
  const author = users.find((u) => u.id === (m.sharedFrom?.userId ?? m.userId))?.name ?? ''
  const share = async () => {
    if (!to || busy) return
    setBusy(true)
    const copy = await chat.shareMessage(m, to)
    setBusy(false)
    if (!copy) return
    onClose()
    toast(`${label(channels.find((c) => c.id === to)!)}에 공유했어요`, { kind: 'ok', action: { label: '가서 보기', run: () => openRoom(to) } })
  }
  return (
    <Modal open title="다른 대화방에 공유" onClose={onClose} onConfirm={share} width={480}
      footer={<><Button variant="ghost" onClick={onClose}>취소</Button><Button variant="primary" disabled={!to || busy} onClick={() => void share()}>공유</Button></>}>
      <blockquote className={s.movePreview}><b>{author}</b> {mdPlain(m.text, 120)}</blockquote>
      <SearchInput placeholder="대화방 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="대화방 찾기" />
      <div className={s.moveList} role="listbox" aria-label="공유할 대화방">
        {rooms.length === 0 && <p className={s.moveEmpty}>공유할 수 있는 대화방이 없어요</p>}
        {rooms.map((c) => (
          <div key={c.id} role="option" aria-selected={to === c.id} tabIndex={0} className={cx(s.moveItem, to === c.id && s.moveOn)}
            onClick={() => setTo(c.id)} onKeyDown={(e) => { if (e.key === ' ') { e.preventDefault(); setTo(c.id) } }}>
            {createElement(roomIcon(c), { size: 15 })}<span>{label(c)}</span>
          </div>
        ))}
      </div>
      <p className={s.moveEmpty} style={{ textAlign: 'left', padding: '10px 2px 0' }}>원글은 그대로 두고, 고른 대화방에 "공유한 메시지"로 남습니다.</p>
    </Modal>
  )
}
