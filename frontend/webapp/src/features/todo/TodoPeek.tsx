// TodoPeek: 큰 체크 + 제목 편집, 시작일·종료일(일수), 연결된 노드(NodeChip + 해제) + [노드 연결]
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { Link2, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Button, IconButton } from '@/design/Button'
import { EmptyState } from '@/design/display'
import { Checkbox, DateInput } from '@/design/inputs'
import { useComposition } from '@/hooks/useComposition'
import { useTodos } from '@/domain/api'
import { todoEnd } from '@/domain/todoRules'
import { NodeChip } from '../node/NodeChip'
import { useTodoActions } from './useTodoActions'
import s from './todo.module.css'

export function TodoPeek({ todoId }: { todoId: string }) {
  const todo = (useTodos().data ?? []).find((t) => t.id === todoId)
  const actions = useTodoActions()
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => { if (draft !== null) void actions.setTitle(todoId, draft); setDraft(null) }
  const onKey = useComposition<HTMLInputElement>(() => commit(), (e) => { if (e.key === 'Escape') setDraft(null) })
  if (!todo) return <EmptyState text="없는 Todo입니다" />
  const days = differenceInCalendarDays(parseISO(todoEnd(todo)), parseISO(todo.date)) + 1
  return (
    <div>
      <div className={s.peekHead}>
        <Checkbox checked={todo.done} onChange={() => void actions.toggleDone(todoId)} aria-label="완료" />
        <input className={s.peekTitle} aria-label="할 일" value={draft ?? todo.title} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={onKey} />
        <IconButton icon={Trash2} label="삭제" onClick={() => void actions.remove(todoId)} />
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 6 }}>
        <label style={{ flex: 1, fontSize: 12, color: 'var(--muted)' }}>시작일<DateInput style={{ display: 'block', width: '100%' }} value={todo.date}
          onChange={(e) => e.target.value && void actions.setPeriod(todoId, e.target.value, todo.end)} /></label>
        <label style={{ flex: 1, fontSize: 12, color: 'var(--muted)' }}>종료일<DateInput style={{ display: 'block', width: '100%' }} value={todo.end ?? ''} min={todo.date}
          onChange={(e) => void actions.setPeriod(todoId, todo.date, e.target.value || null)} /></label>
      </div>
      <p style={{ margin: '0 0 18px', fontSize: 12, color: 'var(--muted)' }}>{days > 1 ? `${days}일 동안` : '하루'}</p>
      <h4 style={{ fontSize: 13, margin: '0 0 8px' }}>연결된 노드</h4>
      <div className={s.links}>
        {todo.nodeIds.map((id) => (
          <div key={id} className={s.link}>
            <NodeChip nodeId={id} />
            <IconButton icon={X} size="sm" label={`${id} 연결 해제`} onClick={() => void actions.setLinks(todoId, todo.nodeIds.filter((x) => x !== id))} />
          </div>
        ))}
        {!todo.nodeIds.length && <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>연결된 노드가 없어요</span>}
      </div>
      <Button size="sm" icon={Link2} style={{ marginTop: 10 }} onClick={() => actions.editLinks(todoId)}>노드 연결</Button>
    </div>
  )
}
