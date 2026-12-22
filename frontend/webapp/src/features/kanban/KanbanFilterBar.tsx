// KanbanFilterBar: 검색 · 담당자(여러 명) · 우선순위 · 마감 · 스프린트(백로그 포함) · 대표 노드 · 필터 지우기 · 연결선 토글
import { Spline, X } from 'lucide-react'
import { FilterChip } from '@/design/choice'
import { Avatar } from '@/design/display'
import { SearchInput, Select } from '@/design/inputs'
import type { Node, Priority, Sprint, User } from '@/domain/types'
import { FamilyFocusChip } from './FamilyFocusChip'
import { activeCount, emptyFilter, type DueFilter, type KanbanFilter } from './kanbanFilter'
import s from './kanban.module.css'

interface Props {
  filter: KanbanFilter
  onChange: (f: KanbanFilter) => void
  members: User[]
  sprints: Sprint[]
  roots: Node[]
  lines?: { on: boolean; toggle: () => void }
}

const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

export function KanbanFilterBar({ filter: f, onChange, members, sprints, roots, lines }: Props) {
  const n = activeCount(f)
  return (
    <div className={s.filterbar}>
      <SearchInput placeholder="번호·제목" value={f.q} onChange={(e) => onChange({ ...f, q: e.target.value })} aria-label="노드 찾기" style={{ width: 170 }} />
      <span className={s.people} role="group" aria-label="담당자">
        {members.map((u) => (
          <button key={u.id} type="button" aria-pressed={f.assignees.includes(u.id)} aria-label={u.name} className={s.person}
            onClick={() => onChange({ ...f, assignees: toggleIn(f.assignees, u.id) })}><Avatar user={u} size={24} /></button>
        ))}
      </span>
      {(['high', 'mid', 'low'] as Priority[]).map((p) => (
        <FilterChip key={p} active={f.priorities.includes(p)} onToggle={() => onChange({ ...f, priorities: toggleIn(f.priorities, p) })}
          color={p === 'high' ? '#c22a2a' : p === 'mid' ? '#a15c07' : '#1d6a9a'}>{p === 'high' ? '높음' : p === 'mid' ? '보통' : '낮음'}</FilterChip>
      ))}
      <Select aria-label="마감" value={f.due ?? ''} onChange={(e) => onChange({ ...f, due: (e.target.value || null) as DueFilter | null })}>
        <option value="">마감 전체</option><option value="late">마감 지남</option><option value="week">7일 이내</option><option value="none">마감 없음</option>
      </Select>
      <Select aria-label="스프린트" value={f.sprint ?? ''} onChange={(e) => onChange({ ...f, sprint: e.target.value || null })}>
        <option value="">스프린트 전체</option>{sprints.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}</option>)}<option value="backlog">백로그</option>
      </Select>
      <Select aria-label="대표 노드" value={f.rootId ?? ''} onChange={(e) => onChange({ ...f, rootId: e.target.value || null })}>
        <option value="">대표 노드 전체</option>{roots.map((r) => <option key={r.id} value={r.id}>{r.id} {r.title}</option>)}
      </Select>
      {n > 0 && <button type="button" className={s.clear} onClick={() => onChange(emptyFilter())}><X size={13} />필터 {n}개 지우기</button>}
      <span style={{ flex: 1 }} />
      <FamilyFocusChip />
      {lines && <FilterChip active={lines.on} onToggle={lines.toggle} icon={Spline}>연결선</FilterChip>}
    </div>
  )
}
