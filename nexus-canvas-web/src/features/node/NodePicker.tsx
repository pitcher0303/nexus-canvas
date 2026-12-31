// NodePicker: 검색 + 여러 개 선택, 트리 들여쓰기 (Todo 연결 편집, Todo 추가)
import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { SearchInput } from '@/design/inputs'
import { cx } from '@/design/cx'
import { useAllNodes, useSpaces } from '@/domain/api'
import { ancestorsOf, descendantsOf, rootsOf } from '@/domain/nodeRules'
import type { Node } from '@/domain/types'
import s from './NodePicker.module.css'

export interface NodePickerProps { value: string[]; onChange: (ids: string[]) => void; spaceId?: string }

export function NodePicker({ value, onChange, spaceId }: NodePickerProps) {
  const [q, setQ] = useState('')
  const all = useAllNodes()
  const spaces = (useSpaces().data ?? []).filter((p) => !spaceId || p.id === spaceId)
  const query = q.trim().toLowerCase()
  const hit = (n: Node) => !query || n.key.toLowerCase().includes(query) || n.title.toLowerCase().includes(query)
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  const byId = new Map(all.map((n) => [n.id, n]))
  return (
    <div className={s.picker}>
      {value.length > 0 && (
        <div className={s.picked}>
          {value.map((id) => (
            <button key={id} type="button" className={s.pill} onClick={() => toggle(id)} aria-label={`${byId.get(id)?.key ?? '노드'} 연결 해제`}>
              <b>{byId.get(id)?.key}</b>{byId.get(id)?.title}<X size={12} />
            </button>
          ))}
        </div>
      )}
      <SearchInput placeholder="노드 번호나 제목으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="노드 찾기" />
      <div className={s.list} role="listbox" aria-multiselectable="true" aria-label="노드 목록">
        {spaces.map((p) => {
          const rows = rootsOf(all, p.id).flatMap((r) => [r, ...descendantsOf(all, r.id)]).filter(hit)
          if (!rows.length) return null
          return (
            <div key={p.id}>
              <div className={s.group}>{p.key} · {p.name}</div>
              {rows.map((n) => {
                const on = value.includes(n.id)
                return (
                  <div key={n.id} role="option" aria-selected={on} tabIndex={0} className={cx(s.opt, on && s.on)}
                    style={{ paddingLeft: 8 + (query ? 0 : ancestorsOf(all, n.id).length * 16) }}
                    onClick={() => toggle(n.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(n.id) } }}>
                    <span className={s.box}>{on && <Check size={12} />}</span><b>{n.key}</b><span className={s.title}>{n.title}</span>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
