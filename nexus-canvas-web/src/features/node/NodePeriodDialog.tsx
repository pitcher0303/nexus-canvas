// NodePeriodDialog: 시작·마감 + "하위 노드도 같은 만큼 이동". 시작 > 마감이면 저장할 때 마감을 시작으로 보정
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { useState } from 'react'
import { Button } from '@/design/Button'
import { Checkbox, DateInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { descendantsOf } from '@/domain/nodeRules'
import { useNodeActions } from './useNodeActions'
import { useNodeInfo } from './useNodeInfo'

export function NodePeriodDialog({ nodeId, onClose }: { nodeId: string; onClose: () => void }) {
  const info = useNodeInfo(nodeId)
  const actions = useNodeActions()
  const [start, setStart] = useState<string | null>(null)
  const [due, setDue] = useState<string | null>(null)
  const [withChildren, setWithChildren] = useState(true)
  if (!info.node) return null
  const s = start ?? info.node.start ?? '', e = due ?? info.node.due ?? ''
  const kids = descendantsOf(info.nodes, nodeId).length
  const days = s && e && e >= s ? differenceInCalendarDays(parseISO(e), parseISO(s)) + 1 : null
  const save = async () => {
    await actions.setPeriod(nodeId, s || null, e || null, withChildren && kids > 0)
    onClose()
  }
  return (
    <Modal open title={`${info.node.key} 기간 편집`} onClose={onClose} onConfirm={save} width={440}
      footer={<>
        <Button variant="ghost" onClick={() => { void actions.setPeriod(nodeId, null, null); onClose() }}>일정 비우기 (백로그)</Button>
        <span style={{ flex: 1 }} />
        <Button variant="ghost" onClick={onClose}>취소</Button>
        <Button variant="primary" onClick={save}>저장</Button>
      </>}>
      <p style={{ margin: '0 0 12px' }}>{info.node.title}</p>
      <div style={{ display: 'flex', gap: 12 }}>
        <label style={{ flex: 1 }}>시작<DateInput value={s} onChange={(ev) => setStart(ev.target.value)} /></label>
        <label style={{ flex: 1 }}>마감<DateInput value={e} onChange={(ev) => setDue(ev.target.value)} /></label>
      </div>
      <p style={{ margin: '-4px 0 12px', fontSize: 12.5, color: s && e && s > e ? 'var(--warn)' : 'var(--muted)' }}>
        {s && e && s > e ? '시작일이 마감일보다 늦어요. 저장하면 마감일을 시작일로 맞춥니다.' : days ? `${days}일` : '시작·마감을 비우면 백로그로 갑니다.'}
      </p>
      {kids > 0 && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 0 }}>
          <span style={{ display: 'inline-flex' }}><Checkbox checked={withChildren} onChange={setWithChildren} /></span>하위 노드 {kids}개도 같은 만큼 이동
        </label>
      )}
    </Modal>
  )
}
