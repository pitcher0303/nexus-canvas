// 담당자 필터: [아바타 + 이름] 칩. 앞의 몇 명과 고른 사람은 칩으로, 나머지는 [+N] 목록(이름 + 태그)에서 고른다
import { useEffect, useRef, useState } from 'react'
import { Avatar, UserTags } from '@/design/display'
import { nameWithTags } from '@/design/userTags'
import type { User } from '@/domain/types'
import s from './kanban.module.css'

export const SHOWN_PEOPLE = 4

export function KanbanPeopleFilter({ members, picked, onToggle }: { members: User[]; picked: string[]; onToggle: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc) }
  }, [open])
  // 앞의 몇 명 + 그 밖에서 고른 사람은 칩으로 늘 보인다 (고른 상태가 숨지 않게)
  const chips = members.filter((u, i) => i < SHOWN_PEOPLE || picked.includes(u.id))
  const rest = members.length - chips.length
  return (
    <span className={s.people} role="group" aria-label="담당자" ref={box}>
      {chips.map((u) => (
        <button key={u.id} type="button" aria-pressed={picked.includes(u.id)} className={s.personChip} aria-label={nameWithTags(u)} onClick={() => onToggle(u.id)}>
          <Avatar user={u} size={20} />{u.name}
        </button>
      ))}
      {rest > 0 && (
        <button type="button" className={s.personMore} aria-expanded={open} aria-label={`담당자 ${rest}명 더 보기`} onClick={() => setOpen(!open)}>+{rest}</button>
      )}
      {open && (
        <div className={s.peoplePop} role="group" aria-label="담당자 전체">
          {members.map((u) => (
            <button key={u.id} type="button" aria-pressed={picked.includes(u.id)} className={s.peopleRow} aria-label={nameWithTags(u)} onClick={() => onToggle(u.id)}>
              <Avatar user={u} size={22} /><b>{u.name}</b><UserTags user={u} />
            </button>
          ))}
        </div>
      )}
    </span>
  )
}
