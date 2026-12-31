// 대화방 창: 멤버(보기·초대·내보내기, 1:1에 추가하면 새 그룹) · 이름 변경 · 새 대화(1:1 / 그룹 / 프로젝트 채널)
import { isPickable, matchUser } from '@/domain/users'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/design/Button'
import { SegmentedControl } from '@/design/choice'
import { cx } from '@/design/cx'
import { Avatar, UserTags } from '@/design/display'
import { SearchInput, Select, TextInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { toast } from '@/design/toast'
import { useChannels, useMe, useSpaces, useUsers } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import { roomName } from './room'
import { useRoomDialogs } from './roomMenu'
import s from './chatPage.module.css'

export function RoomDialogs() {
  const { members, rename, newChat } = useRoomDialogs()
  return <>{members && <MembersDialog key={members.id} />}{rename && <RenameDialog key={rename} />}{newChat && <NewChatDialog />}</>
}

function MembersDialog() {
  const req = useRoomDialogs((st) => st.members)!
  const ch = (useChannels().data ?? []).find((c) => c.id === req.id)
  const users = useUsers().data ?? []
  const me = useMe().data
  const chat = useChatActions()
  const navigate = useNavigate()
  const [pick, setPick] = useState<string[]>([])
  const [q, setQ] = useState('')
  const close = () => useRoomDialogs.setState({ members: null })
  if (!ch) return null
  const inRoom = users.filter((u) => ch.members.includes(u.id)), others = users.filter((u) => !ch.members.includes(u.id) && isPickable(u))
  const invite = async () => {
    if (!pick.length) return
    if (ch.type === 'dm') {   // 1:1에 사람을 더하면 새 그룹을 만든다
      const g = await chat.createRoom({ type: 'group', name: [...inRoom, ...users.filter((u) => pick.includes(u.id))].map((u) => u.name).join(', '), members: [...ch.members, ...pick] })
      if (g) { toast('새 그룹 대화를 만들었어요', { kind: 'ok' }); navigate(`/chat/${g.id}`) }
    } else await chat.setRoomMembers(ch.id, [...ch.members, ...pick])
    setPick([]); close()
  }
  return (
    <Modal open title={`${roomName(ch, users, me?.id)} 멤버`} onClose={close} width={440}
      footer={<><Button variant="ghost" onClick={close}>닫기</Button><Button variant="primary" disabled={!pick.length} onClick={() => void invite()}>{ch.type === 'dm' ? '그룹 만들기' : '초대'}</Button></>}>
      {inRoom.map((u) => (
        <div key={u.id} className={s.memberRow}>
          <Avatar user={u} size={26} /><b>{u.name}</b><UserTags user={u} />{u.id === me?.id && <small>나</small>}<span style={{ flex: 1 }} />
          {ch.type !== 'dm' && u.id !== me?.id && <Button size="sm" variant="ghost" onClick={() => {
            const before = ch.members
            void chat.setRoomMembers(ch.id, ch.members.filter((m) => m !== u.id))
            toast(`${u.name}님을 내보냈어요`, { action: { label: '되돌리기', run: () => void chat.setRoomMembers(ch.id, before) } })
          }}>내보내기</Button>}
        </div>
      ))}
      {others.length > 0 && <><div className={s.pickHead}>{ch.type === 'dm' ? '사람 추가해 그룹 만들기' : '초대할 사람'}</div>
        <SearchInput className={s.userSearch} aria-label="사용자 찾기" placeholder="이름·아이디·태그로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className={s.pills}>{others.filter((u) => pick.includes(u.id) || matchUser(u, q)).map((u) => (
          <button key={u.id} type="button" aria-pressed={pick.includes(u.id)} className={cx(s.pill, pick.includes(u.id) && s.pillOn)}
            onClick={() => setPick(pick.includes(u.id) ? pick.filter((x) => x !== u.id) : [...pick, u.id])}><Avatar user={u} size={18} />{u.name}<UserTags user={u} max={2} /></button>
        ))}</div></>}
    </Modal>
  )
}

function RenameDialog() {
  const id = useRoomDialogs((st) => st.rename)!
  const ch = (useChannels().data ?? []).find((c) => c.id === id)
  const chat = useChatActions()
  const [name, setName] = useState(ch?.name ?? '')
  const close = () => useRoomDialogs.setState({ rename: null })
  const save = async () => { if (name.trim()) { await chat.updateRoom(id, { name }); close() } }
  return (
    <Modal open title="대화방 이름 변경" onClose={close} onConfirm={save} width={400}
      footer={<><Button variant="ghost" onClick={close}>취소</Button><Button variant="primary" disabled={!name.trim()} onClick={save}>저장</Button></>}>
      <label>이름<TextInput value={name} onChange={(e) => setName(e.target.value)} /></label>
    </Modal>
  )
}

function NewChatDialog() {
  const users = useUsers().data ?? []
  const spaces = useSpaces().data ?? []
  const me = useMe().data
  const chat = useChatActions()
  const navigate = useNavigate()
  const [type, setType] = useState<'dm' | 'group' | 'channel'>('dm')
  const [pick, setPick] = useState<string[]>([])
  const [name, setName] = useState('')
  const [q, setQ] = useState('')
  const [spaceId, setSpaceId] = useState(spaces[0]?.id ?? '')
  const close = () => useRoomDialogs.setState({ newChat: false })
  const others = users.filter((u) => u.id !== me?.id && isPickable(u) && (type !== 'channel' || spaces.find((p) => p.id === spaceId)?.members.includes(u.id)))
  // 고른 사람은 검색어에 안 맞아도 남긴다
  const shown = others.filter((u) => pick.includes(u.id) || matchUser(u, q))
  const valid = type === 'dm' ? pick.length === 1 : type === 'group' ? pick.length > 0 && !!name.trim() : !!name.trim() && !!spaceId
  const toggle = (id: string) => setPick(type === 'dm' ? [id] : pick.includes(id) ? pick.filter((x) => x !== id) : [...pick, id])
  const create = async () => {
    if (!valid) return
    const members = type === 'channel' ? spaces.find((p) => p.id === spaceId)?.members ?? [] : pick
    const ch = await chat.createRoom({ type, name, members, spaceId: type === 'channel' ? spaceId : null })
    if (ch) { close(); navigate(`/chat/${ch.id}`) }
  }
  return (
    <Modal open title="새 대화" onClose={close} onConfirm={create} width={480}
      footer={<><Button variant="ghost" onClick={close}>취소</Button><Button variant="primary" disabled={!valid} onClick={create}>시작</Button></>}>
      <SegmentedControl label="대화 종류" value={type} onChange={(v) => { setType(v); setPick([]); setQ('') }} items={[['dm', '1:1'], ['group', '그룹'], ['channel', '스페이스 채널']]} />
      <div style={{ height: 12 }} />
      {type !== 'dm' && <label>이름<TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder={type === 'channel' ? '예: nexus-design' : '예: 점심 메이트'} /></label>}
      {type === 'channel' && <label>스페이스<Select value={spaceId} onChange={(e) => setSpaceId(e.target.value)}>{spaces.map((p) => <option key={p.id} value={p.id}>{p.key} · {p.name}</option>)}</Select></label>}
      {type !== 'channel' ? (<>
        <SearchInput className={s.userSearch} aria-label="사용자 찾기" placeholder="이름·아이디·태그로 찾기" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className={s.pills}>{shown.map((u) => (
          <button key={u.id} type="button" aria-pressed={pick.includes(u.id)} className={cx(s.pill, pick.includes(u.id) && s.pillOn)} onClick={() => toggle(u.id)}><Avatar user={u} size={18} />{u.name}<UserTags user={u} max={2} /></button>
        ))}</div>
      {!shown.length && <p className={s.none}>찾는 사용자가 없어요</p>}</>) : <p className={s.none}>스페이스 멤버 {others.length + 1}명이 자동으로 들어갑니다.</p>}
    </Modal>
  )
}
