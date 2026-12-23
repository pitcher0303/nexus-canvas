// MessageMoveDialog: 메시지(다른 사람 것 포함)를 다른 대화방(채널·1:1·그룹·나와의 대화·열린 스레드)으로 옮긴다
import { createElement, useState } from 'react'
import { Button } from '@/design/Button'
import { cx } from '@/design/cx'
import { Checkbox, SearchInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { toast } from '@/design/toast'
import { useChannels, useMe, useUsers } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import type { Message } from '@/domain/types'
import { mdPlain } from '@/shared/renderMarkdown'
import { openRoom } from '@/shared/openRoom'
import { roomIcon, roomName } from './room'
import s from './chatPage.module.css'

export function MessageMoveDialog({ message: m, onClose }: { message: Message; onClose: () => void }) {
  const channels = useChannels().data ?? []
  const users = useUsers().data ?? []
  const me = useMe().data
  const chat = useChatActions()
  const [q, setQ] = useState('')
  const [to, setTo] = useState<string | null>(null)
  const [note, setNote] = useState(true)
  const [busy, setBusy] = useState(false)
  const name = (id: string) => roomName(channels.find((c) => c.id === id), users, me?.id)
  const label = (c: (typeof channels)[number]) => (c.type === 'thread' ? `${c.nodeId} 스레드` : name(c.id))
  const rooms = channels.filter((c) => c.id !== m.channelId && !c.hidden && !(c.type === 'thread' && c.closed) && (!me || c.members.includes(me.id)))
    .filter((c) => !q.trim() || label(c).toLowerCase().includes(q.trim().toLowerCase()))
  const move = async () => {
    if (!to || busy) return
    setBusy(true)
    const moved = await chat.moveMessage(m, to, note)
    setBusy(false)
    if (!moved) return
    onClose()
    toast(`${label(channels.find((c) => c.id === to)!)}(으)로 옮겼어요`, { kind: 'ok', action: { label: '가서 보기', run: () => openRoom(to) } })
  }
  return (
    <Modal open title="다른 대화방으로 옮기기" onClose={onClose} onConfirm={move} width={480}
      footer={<><Button variant="ghost" onClick={onClose}>취소</Button><Button variant="primary" disabled={!to || busy} onClick={() => void move()}>옮기기</Button></>}>
      <blockquote className={s.movePreview}>{mdPlain(m.text, 120)}</blockquote>
      <SearchInput placeholder="대화방 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="대화방 찾기" />
      <div className={s.moveList} role="listbox" aria-label="옮길 대화방">
        {rooms.length === 0 && <p className={s.moveEmpty}>옮길 수 있는 대화방이 없어요</p>}
        {rooms.map((c) => (
          <div key={c.id} role="option" aria-selected={to === c.id} tabIndex={0} className={cx(s.moveItem, to === c.id && s.moveOn)}
            onClick={() => setTo(c.id)} onKeyDown={(e) => { if (e.key === ' ') { e.preventDefault(); setTo(c.id) } }}>
            {createElement(roomIcon(c), { size: 15 })}<span>{label(c)}</span>
          </div>
        ))}
      </div>
      <label className={s.moveNote}><Checkbox size="sm" checked={note} onChange={setNote} />원래 대화방에 "옮겼습니다" 안내 남기기</label>
    </Modal>
  )
}
