// ProfileDialog: 내 프로필 · 태그 편집. 태그는 팀·역할 표시와 동명이인 구분용 (#선임, #모바일 결재). 첫 태그가 대표 태그, 다른 곳에서는 최대 3개
import { useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/design/Button'
import { Avatar } from '@/design/display'
import { Modal } from '@/design/Modal'
import { toast } from '@/design/toast'
import { MAX_SHOWN_TAGS } from '@/design/userTags'
import { qk, send, useMe } from '@/domain/api'
import { errorText } from '@/domain/spaces'
import type { User } from '@/domain/types'
import { fromUser, type UserDto } from '@/domain/wire'
import { isComposing } from '@/hooks/useComposition'
import s from './ProfileDialog.module.css'

const clean = (t: string) => t.replace(/^#+/, '').trim().replace(/\s+/g, ' ')

/** 내 정보가 오기 전에 열리면 빈 태그로 시작해 저장 때 기존 태그를 지워 버리므로, 정보가 온 뒤에 폼을 그린다 */
export function ProfileDialog({ onClose }: { onClose: () => void }) {
  const me = useMe().data
  return me ? <ProfileForm me={me} onClose={onClose} /> : null
}

function ProfileForm({ me, onClose }: { me: User; onClose: () => void }) {
  const qc = useQueryClient()
  const [tags, setTags] = useState<string[]>(me.tags ?? [])
  const [text, setText] = useState('')
  const add = () => {
    const t = clean(text)
    if (!t) return
    if (t.length > 20) { toast('태그는 20자까지예요', { kind: 'warn' }); return }
    if (tags.length >= 10) { toast('태그는 10개까지예요', { kind: 'warn' }); return }
    if (!tags.includes(t)) setTags([...tags, t])
    setText('')
  }
  const move = (i: number, d: -1 | 1) => { const n = [...tags]; [n[i], n[i + d]] = [n[i + d]!, n[i]!]; setTags(n) }
  const save = async () => {
    const all = text.trim() ? [...tags, clean(text)] : tags
    try {
      const u = fromUser(await send<UserDto>('PATCH', '/me', { tags: all }))
      qc.setQueryData(qk.me, u)
      qc.setQueryData<User[]>(qk.users, (old) => old?.map((x) => (x.id === u.id ? u : x)))
      toast('태그를 저장했어요', { kind: 'ok' }); onClose()
    } catch (e) { toast(errorText(e, '태그를 저장하지 못했어요'), { kind: 'warn' }) }
  }
  return (
    <Modal open title="내 프로필" onClose={onClose} onConfirm={() => void save()} width={460}
      footer={<><Button variant="ghost" onClick={onClose}>취소</Button><Button variant="primary" onClick={() => void save()}>저장</Button></>}>
      <div className={s.who}><Avatar user={me} size={40} /><div><b>{me.name}</b><small>{me.loginId}</small></div></div>
      <h4 className={s.h}>내 태그 <small>이름 옆에 붙어 동명이인·역할을 구분합니다. 다른 화면에는 앞의 {MAX_SHOWN_TAGS}개만 보여요</small></h4>
      <div className={s.box}>
        {tags.map((t, i) => (
          <span key={t} className={i < MAX_SHOWN_TAGS ? s.tag : `${s.tag} ${s.hidden}`}>
            {i > 0 && <button type="button" aria-label={`${t} 앞으로`} onClick={() => move(i, -1)}>‹</button>}
            #{t}
            <button type="button" aria-label={`${t} 지우기`} onClick={() => setTags(tags.filter((x) => x !== t))}><X size={11} /></button>
          </span>
        ))}
        <input value={text} placeholder={tags.length ? '태그 추가 (Enter)' : '예: 선임, 모바일 결재 (Enter로 추가)'} aria-label="태그 추가"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (isComposing(e)) return
            if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); e.stopPropagation(); add() }
            else if (e.key === 'Backspace' && !text && tags.length) setTags(tags.slice(0, -1))
          }} />
      </div>
      <p className={s.note}>첫 번째 태그가 대표 태그로, 채팅 이름 옆에 흐리게 붙습니다. 흐린 태그는 다른 화면에서 숨겨집니다. ‹ 로 순서를 바꾸세요.</p>
    </Modal>
  )
}
