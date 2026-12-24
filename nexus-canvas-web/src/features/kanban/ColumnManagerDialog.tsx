// ColumnManagerDialog: 스테이지(상태, 예전 컬럼) 이름 변경 · 추가 · 삭제(노드는 첫 컬럼으로) · 완료 컬럼 지정
import { useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button, IconButton } from '@/design/Button'
import { TextInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { toast } from '@/design/toast'
import { qk, send } from '@/domain/api'
import { patchNodes } from '@/domain/cache'
import { defaultStatusColor, STATUS_COLORS, statusColor } from '@/domain/statusColors'
import type { Node, Project, Status } from '@/domain/types'
import s from './kanban.module.css'

export function ColumnManagerDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const qc = useQueryClient()
  // 지금 보이는 색을 그대로 담아 둔다 (순서를 바꿔도 색이 따라가게)
  const [cols, setCols] = useState<Status[]>(project.statuses.map((x) => ({ ...x, color: statusColor(project, x.id) })))
  const [busy, setBusy] = useState(false)
  const [picking, setPicking] = useState<string | null>(null)
  const set = (i: number, patch: Partial<Status>) => setCols(cols.map((c, j) => (j === i ? { ...c, ...patch } : patch.done ? { ...c, done: false } : c)))
  const move = (i: number, d: number) => { const n = [...cols]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x!); setCols(n) }
  const valid = cols.length > 0 && cols.every((c) => c.name.trim()) && cols.filter((c) => c.done).length === 1
  const save = async () => {
    if (!valid || busy) return
    setBusy(true)
    try {
      const res = await send<{ project: Project; moved: Node[] }>('PUT', `/projects/${project.id}/statuses`, { statuses: cols })
      qc.setQueryData<Project[]>(qk.projects, (old) => old?.map((p) => (p.id === project.id ? res.project : p)))
      patchNodes(qc, res.moved)
      toast(res.moved.length ? `스테이지를 저장했어요. 노드 ${res.moved.length}개를 '${cols[0]!.name}'(으)로 옮겼어요` : '스테이지를 저장했어요', { kind: 'ok' })
      onClose()
    } catch { toast('스테이지를 저장하지 못했어요', { kind: 'warn' }) } finally { setBusy(false) }
  }
  return (
    <Modal open title={`${project.key} 스테이지 관리`} onClose={onClose} onConfirm={save} width={480}
      footer={<><Button variant="ghost" onClick={onClose}>취소</Button><Button variant="primary" onClick={save} disabled={!valid} loading={busy}>저장</Button></>}>
      <p style={{ margin: '0 0 10px', fontSize: 12.5 }}>스테이지를 지우면 그 스테이지의 노드는 첫 스테이지로 옮겨집니다. 완료 스테이지는 하나만 지정합니다.</p>
      {cols.map((c, i) => (
        <div key={c.id} className={s.colRow}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" className={s.colSwatch} style={{ background: c.color }} aria-label={`${c.name} 색 고르기`} aria-expanded={picking === c.id}
            onClick={() => setPicking(picking === c.id ? null : c.id)} />
          <TextInput aria-label={`스테이지 ${i + 1} 이름`} value={c.name} onChange={(e) => set(i, { name: e.target.value })} style={{ flex: 1 }} />
          <Button size="sm" variant={c.done ? 'primary' : 'ghost'} aria-pressed={!!c.done} onClick={() => set(i, { done: true })}>완료</Button>
          <IconButton icon={ArrowUp} size="sm" label="위로" disabled={i === 0} onClick={() => move(i, -1)} />
          <IconButton icon={ArrowDown} size="sm" label="아래로" disabled={i === cols.length - 1} onClick={() => move(i, 1)} />
          <IconButton icon={Trash2} size="sm" label="스테이지 삭제" disabled={cols.length <= 1} onClick={() => setCols(cols.filter((_, j) => j !== i))} />
        </div>
        {picking === c.id && (
          <div className={s.swatches} role="radiogroup" aria-label={`${c.name} 색`}>
            {STATUS_COLORS.map((k) => (
              <button key={k.value} type="button" role="radio" aria-checked={c.color === k.value} aria-label={k.name} title={k.name}
                className={s.swatch} style={{ background: k.value }} onClick={() => { set(i, { color: k.value }); setPicking(null) }} />
            ))}
          </div>
        )}
        </div>
      ))}
      <Button size="sm" icon={Plus} onClick={() => setCols([...cols, { id: `st-${Date.now().toString(36)}`, name: '새 스테이지', color: defaultStatusColor([...cols, { id: '', name: '' }], cols.length) }])}>스테이지 추가</Button>
    </Modal>
  )
}
