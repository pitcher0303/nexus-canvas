// TodoPeek: 큰 체크 + 제목 편집, 시작일·종료일(일수), 메모(마크다운), 체크리스트, 연결된 노드(NodeChip + 해제) + [노드 연결]
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { Link2, Pencil, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Button, IconButton } from '@/design/Button'
import { EmptyState } from '@/design/display'
import { Checkbox, DateInput } from '@/design/inputs'
import { useComposition } from '@/hooks/useComposition'
import { useFocuses } from '@/domain/api'
import { todoEnd } from '@/domain/todoRules'
import { Markdown } from '@/shared/Markdown'
import { MarkdownEditor } from '@/shared/MarkdownEditor'
import { NodeChip } from '../node/NodeChip'
import { useNodeKeyOf } from '../node/useNodeKey'
import { TodoChecklist } from './TodoChecklist'
import { useTodoActions } from './useTodoActions'
import s from './todo.module.css'

export function TodoPeek({ todoId }: { todoId: string }) {
  const todo = (useFocuses().data ?? []).find((t) => t.id === todoId)
  const actions = useTodoActions()
  const keyOf = useNodeKeyOf()
  const [draft, setDraft] = useState<string | null>(null)
  const [memo, setMemo] = useState<string | null>(null)   // null = 보기, 문자열 = 편집 중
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
      <section className={s.sec}>
        <h4>메모 {memo === null && <IconButton icon={Pencil} size="sm" label="메모 편집" onClick={() => setMemo(todo.memo ?? '')} />}</h4>
        {memo !== null ? (
          <>
            <MarkdownEditor value={memo} onChange={setMemo} rows={6} label="메모" placeholder="메모를 마크다운으로 적을 수 있어요" />
            <div className={s.memoBtns}>
              <Button size="sm" variant="ghost" onClick={() => setMemo(null)}>취소</Button>
              <Button size="sm" variant="primary" onClick={() => { void actions.setMemo(todoId, memo); setMemo(null) }}>저장</Button>
            </div>
          </>
        ) : todo.memo?.trim()
          ? <div className={s.memo} onDoubleClick={() => setMemo(todo.memo ?? '')}><Markdown source={todo.memo} /></div>
          : <button type="button" className={s.memoEmpty} onClick={() => setMemo('')}>메모 추가… (마크다운)</button>}
      </section>
      <TodoChecklist todo={todo} />
      <h4 style={{ fontSize: 13, margin: '0 0 8px' }}>연결된 노드</h4>
      <div className={s.links}>
        {todo.nodeIds.map((id) => (
          <div key={id} className={s.link}>
            <NodeChip nodeId={id} />
            <IconButton icon={X} size="sm" label={`${keyOf(id)} 연결 해제`} onClick={() => void actions.setLinks(todoId, todo.nodeIds.filter((x) => x !== id))} />
          </div>
        ))}
        {!todo.nodeIds.length && <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>연결된 노드가 없어요</span>}
      </div>
      <Button size="sm" icon={Link2} style={{ marginTop: 10 }} onClick={() => actions.editLinks(todoId)}>노드 연결</Button>
    </div>
  )
}
