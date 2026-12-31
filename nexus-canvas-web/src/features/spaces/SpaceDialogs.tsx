// 프로젝트 창: 만들기(이름·키·설명·팀원) · 이름/설명 편집 · 멤버 초대
import { isPickable } from '@/domain/users'
import { useState } from 'react'
import { Button } from '@/design/Button'
import { cx } from '@/design/cx'
import { Avatar, AvatarWithTag } from '@/design/display'
import { Checkbox, SearchInput, TextInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { useMe, useSpaces, useUsers } from '@/domain/api'
import { useSpaceActions } from '@/domain/spaces'
import type { Space } from '@/domain/types'
import { MarkdownEditor } from '@/shared/MarkdownEditor'
import { useUiStore } from '@/stores/ui'
import s from './spaces.module.css'

/** MemberPicker: 이름 알약 토글. fixed는 끌 수 없음(나) */
function MemberPicker({ value, onChange, fixed = [] }: { value: string[]; onChange: (v: string[]) => void; fixed?: string[] }) {
  const users = useUsers().data ?? []
  return (
    <div className={s.pills} role="group" aria-label="팀원">
      {users.map((u) => {
        const on = value.includes(u.id) || fixed.includes(u.id)
        return (
          <button key={u.id} type="button" aria-pressed={on} disabled={fixed.includes(u.id)} className={cx(s.pill, on && s.pillOn)}
            onClick={() => onChange(on ? value.filter((x) => x !== u.id) : [...value, u.id])}><Avatar user={u} size={18} />{u.name}</button>
        )
      })}
    </div>
  )
}

export function SpaceCreateDialog({ onClose }: { onClose: () => void }) {
  const spaces = useSpaces().data ?? []
  const me = useMe().data
  const pa = useSpaceActions()
  const setSpace = useUiStore((st) => st.setSpace)
  const [name, setName] = useState('')
  const [key, setKey] = useState('')
  const [desc, setDesc] = useState('')
  const [members, setMembers] = useState<string[]>([])
  const [openToAll, setOpenToAll] = useState(false)   // 전역 관리자만 고를 수 있다
  const admin = me?.role === 'admin'
  const k = key.trim().toUpperCase()
  const keyErr = !k ? '' : !/^[A-Z]{2,5}$/.test(k) ? '영문 2~5자로 적어 주세요' : spaces.some((p) => p.key === k) ? '이미 쓰는 키예요' : ''
  const valid = name.trim() && k && !keyErr
  const submit = async () => {
    if (!valid) return
    const p = await pa.create({ name, key: k, desc, members, ...(admin && openToAll ? { openToAll: true } : {}) })
    if (p) { setSpace(p.id); onClose() }
  }
  return (
    <Modal open title="새 스페이스" onClose={onClose} onConfirm={submit} width={560}
      footer={<><Button variant="ghost" onClick={onClose}>취소</Button><Button variant="primary" disabled={!valid} onClick={submit}>만들기</Button></>}>
      <label>이름<TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 모바일 결재" /></label>
      <label>키 (노드 번호 앞에 붙어요)<TextInput value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} placeholder="예: PAY" maxLength={5} /></label>
      {keyErr && <p role="alert" className={s.err}>{keyErr}</p>}
      <div className={s.fieldLabel}>설명</div>
      <MarkdownEditor value={desc} onChange={setDesc} rows={4} label="스페이스 설명" />
      {admin && (
        <div className={s.openToAll}>
          <Checkbox size="sm" checked={openToAll} aria-label="전체 공개" onChange={() => setOpenToAll(!openToAll)} />
          <span><b>전체 공개</b> · 모든 사용자가 멤버가 되고, 새로 가입한 사람도 자동으로 들어와요. 멤버를 뺄 수 없고 나중에 끌 수 없어요.</span>
        </div>
      )}
      <div className={s.fieldLabel}>팀원</div>
      {openToAll && admin
        ? <p className={s.hint}>전체 공개 스페이스는 모든 사용자가 멤버예요.</p>
        : <MemberPicker value={members} onChange={setMembers} fixed={me ? [me.id] : []} />}
      <p className={s.hint}>기본 스테이지(할 일 · 진행 중 · 완료)과 #{k ? k.toLowerCase() : '키'}-general 채널이 함께 만들어져요.</p>
    </Modal>
  )
}

export function SpaceEditDialog({ space, onClose }: { space: Space; onClose: () => void }) {
  const pa = useSpaceActions()
  const [name, setName] = useState(space.name)
  const [desc, setDesc] = useState(space.desc)
  const save = async () => { if (!name.trim()) return; await pa.update(space.id, { name, desc }); onClose() }
  return (
    <Modal open title={`${space.key} 스페이스 정보`} onClose={onClose} onConfirm={save} width={560}
      footer={<><Button variant="ghost" onClick={onClose}>취소</Button><Button variant="primary" disabled={!name.trim()} onClick={save}>저장</Button></>}>
      <label>이름<TextInput value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div className={s.fieldLabel}>설명</div>
      <MarkdownEditor value={desc} onChange={setDesc} rows={6} label="스페이스 설명" />
    </Modal>
  )
}

/** 이름 검색 → 행마다 [초대]. 초대하면 프로젝트 채널 멤버도 같이 늘어난다 */
export function InviteDialog({ space, onClose }: { space: Space; onClose: () => void }) {
  const users = useUsers().data ?? []
  const pa = useSpaceActions()
  const [q, setQ] = useState('')
  const list = users.filter((u) => !space.members.includes(u.id) && isPickable(u) && (!q.trim() || `${u.name} ${u.loginId}`.includes(q.trim())))
  return (
    <Modal open title={`${space.key} 멤버 초대`} onClose={onClose} width={440} footer={<Button onClick={onClose}>닫기</Button>}>
      <SearchInput placeholder="이름·아이디로 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="사람 찾기" style={{ width: '100%', marginBottom: 10 }} />
      {list.map((u) => (
        <div key={u.id} className={s.member}>
          <AvatarWithTag user={u} size={26} /><b>{u.name}</b><small>{u.loginId}</small><span style={{ flex: 1 }} />
          <Button size="sm" variant="primary" onClick={() => void pa.setMembers(space.id, [...space.members, u.id], `${u.name}님을 초대했어요`)}>초대</Button>
        </div>
      ))}
      {!list.length && <p className={s.none}>초대할 사람이 없어요</p>}
    </Modal>
  )
}
