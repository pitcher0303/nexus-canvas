// TodoQuickAdd: Todo를 만드는 유일한 창. 할 일 · 시작일~종료일(비우면 하루) · 빠른 날짜 · 연결 노드. 제목의 #노드ID도 연결
import { format, nextFriday, isFriday } from 'date-fns'
import { useState } from 'react'
import { Button } from '@/design/Button'
import { DateInput, TextInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { useFocuses } from '@/domain/api'
import { nodeIdsInText } from '@/domain/todoRules'
import type { TodoAddRequest } from '@/stores/dialogs'
import { NodePicker } from '../node/NodePicker'
import { todayIso, tomorrowIso, useTodoActions } from './useTodoActions'

const friday = () => { const d = new Date(); return format(isFriday(d) ? d : nextFriday(d), 'yyyy-MM-dd') }

export function TodoQuickAdd({ req, onClose }: { req: TodoAddRequest; onClose: () => void }) {
  const actions = useTodoActions()
  useFocuses()   // 중복 안내에 쓸 목록을 받아 둔다
  const [title, setTitle] = useState(req.title ?? '')
  const [date, setDate] = useState(req.date ?? todayIso())
  const [end, setEnd] = useState('')
  const [nodeIds, setNodeIds] = useState<string[]>(req.nodeIds ?? [])
  const [busy, setBusy] = useState(false)
  const input = { title, date, end: end || null, nodeIds }
  const dup = title.trim() ? actions.wouldDuplicate(input) : false
  const fromTitle = nodeIdsInText(title).filter((id) => !nodeIds.includes(id))
  const submit = async () => {
    if (!title.trim() || !date || busy) return
    setBusy(true)
    const res = await actions.add(input)
    setBusy(false)
    if (res) onClose()
  }
  const quick: [string, string][] = [['오늘', todayIso()], ['내일', tomorrowIso()], ['이번 주 금요일', friday()]]
  return (
    <Modal open title="Todo 추가" onClose={onClose} onConfirm={submit} width={520}
      footer={<>
        <Button variant="ghost" onClick={onClose}>취소</Button>
        <Button variant="primary" onClick={submit} loading={busy} disabled={!title.trim()}>{dup ? '연결만 합치기' : '추가'}</Button>
      </>}>
      <label>할 일<TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: #NX-104 시안 확인" /></label>
      {dup && <p role="note" style={{ margin: '-6px 0 12px', fontSize: 12.5, color: 'var(--warn)' }}>같은 날 같은 제목의 Todo가 있어요. 새로 만들지 않고 연결 노드만 합칩니다.</p>}
      <div style={{ display: 'flex', gap: 12 }}>
        <label style={{ flex: 1 }}>시작일<DateInput value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label style={{ flex: 1 }}>종료일 (비우면 하루)<DateInput value={end} min={date} onChange={(e) => setEnd(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', gap: 6, margin: '-4px 0 14px' }}>
        {quick.map(([label, d]) => <Button key={label} size="sm" variant={date === d ? 'primary' : 'default'} onClick={() => setDate(d)}>{label}</Button>)}
      </div>
      <div style={{ fontSize: 13, fontWeight: 550, marginBottom: 6 }}>연결 노드{fromTitle.length > 0 && <span style={{ color: 'var(--muted)', fontWeight: 400 }}> · 제목에서 {fromTitle.join(', ')} 도 연결</span>}</div>
      <NodePicker value={nodeIds} onChange={setNodeIds} />
    </Modal>
  )
}
