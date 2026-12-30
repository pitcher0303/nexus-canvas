// TodoChecklist: Todo 안의 작은 단계 목록. 체크 · 글자 눌러 고치기 · 삭제 · 맨 아래 입력으로 추가(Enter)
import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import { Checkbox } from '@/design/inputs'
import type { ChecklistItem, Focus } from '@/domain/types'
import { isComposing } from '@/hooks/useComposition'
import { useTodoActions } from './useTodoActions'
import s from './todo.module.css'

const newId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function TodoChecklist({ todo }: { todo: Focus }) {
  const actions = useTodoActions()
  const items = todo.checklist ?? []
  const [text, setText] = useState('')
  const [edit, setEdit] = useState<{ id: string; text: string } | null>(null)
  const save = (next: (current: ChecklistItem[]) => ChecklistItem[]) => void actions.setChecklist(todo.id, next)
  const add = () => { if (!text.trim()) return; const added = { id: newId(), text: text.trim(), done: false }; save((cur) => [...cur, added]); setText('') }
  const rename = () => {
    if (!edit) return
    const { id, text: next } = edit
    save((cur) => (next.trim() ? cur.map((c) => (c.id === id ? { ...c, text: next.trim() } : c)) : cur.filter((c) => c.id !== id)))
    setEdit(null)
  }
  const doneCount = items.filter((c) => c.done).length
  return (
    <section className={s.sec}>
      <h4>체크리스트 {items.length > 0 && <small>{doneCount}/{items.length}</small>}</h4>
      {items.length > 0 && <div className={s.clBar} aria-hidden="true"><i style={{ width: `${(doneCount / items.length) * 100}%` }} /></div>}
      <ul className={s.cl} aria-label="체크리스트">
        {items.map((c) => (
          <li key={c.id} className={cx(c.done && s.clDone)}>
            <Checkbox size="sm" checked={c.done} aria-label={`${c.text} 완료`} onChange={() => save((cur) => cur.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)))} />
            {edit?.id === c.id
              ? <input autoFocus className={s.clInput} value={edit.text} aria-label="단계 고치기" onChange={(e) => setEdit({ id: c.id, text: e.target.value })} onBlur={rename}
                  onKeyDown={(e) => { if (isComposing(e)) return; if (e.key === 'Enter') rename(); if (e.key === 'Escape') setEdit(null) }} />
              : <span className={s.clText} onClick={() => setEdit({ id: c.id, text: c.text })}>{c.text}</span>}
            <IconButton icon={X} size="sm" label={`${c.text} 삭제`} onClick={() => save((cur) => cur.filter((x) => x.id !== c.id))} />
          </li>
        ))}
      </ul>
      <div className={s.clAdd}>
        <Plus size={14} />
        <input value={text} placeholder="단계 추가 (Enter)" aria-label="단계 추가" onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (!isComposing(e) && e.key === 'Enter') { e.preventDefault(); add() } }} />
      </div>
      {items.length > 0 && doneCount === items.length && !todo.done && <p className={s.clHint}>단계를 모두 끝냈어요. 위의 체크로 Todo도 완료할 수 있어요.</p>}
    </section>
  )
}
