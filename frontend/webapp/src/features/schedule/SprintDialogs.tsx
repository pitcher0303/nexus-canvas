// SprintEditDialog (이름·시작·종료) + SprintDeleteDialog (속한 노드: 그대로 / 다음 스프린트로 / 백로그로)
import { useState } from 'react'
import { Button } from '@/design/Button'
import { SegmentedControl } from '@/design/choice'
import { DateInput, TextInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { useNodes } from '@/domain/api'
import { sprintOf } from '@/domain/nodeRules'
import { useSprintActions, useSprintDialogs, type SprintNodePolicy } from './useSprintActions'

export function SprintDialogs() {
  const { edit, remove } = useSprintDialogs()
  return (
    <>
      {edit && <EditDialog key={edit.id ?? 'new'} />}
      {remove && <DeleteDialog key={remove.id} />}
    </>
  )
}

function EditDialog() {
  const sp = useSprintDialogs((s) => s.edit)!
  const actions = useSprintActions()
  const [name, setName] = useState(sp.name ?? '')
  const [start, setStart] = useState(sp.start ?? '')
  const [end, setEnd] = useState(sp.end ?? '')
  const close = () => useSprintDialogs.setState({ edit: null })
  const valid = name.trim() && start && end && start <= end
  const save = async () => { if (valid && await actions.save({ ...sp, name, start, end })) close() }
  return (
    <Modal open title={sp.id ? '스프린트 편집' : '스프린트 추가'} onClose={close} onConfirm={save} width={420}
      footer={<><Button variant="ghost" onClick={close}>취소</Button><Button variant="primary" disabled={!valid} onClick={save}>저장</Button></>}>
      <label>이름<TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Sprint 4" /></label>
      <div style={{ display: 'flex', gap: 12 }}>
        <label style={{ flex: 1 }}>시작<DateInput value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label style={{ flex: 1 }}>종료<DateInput value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></label>
      </div>
      {start && end && start > end && <p role="note" style={{ margin: 0, color: 'var(--warn)', fontSize: 12.5 }}>종료일이 시작일보다 빨라요</p>}
    </Modal>
  )
}

function DeleteDialog() {
  const sp = useSprintDialogs((s) => s.remove)!
  const nodes = useNodes(sp.projectId).data ?? []
  const actions = useSprintActions()
  const [how, setHow] = useState<SprintNodePolicy>('keep')
  const count = nodes.filter((n) => sprintOf([sp], n)?.id === sp.id).length
  const close = () => useSprintDialogs.setState({ remove: null })
  const run = async () => { await actions.remove(sp, how); close() }
  return (
    <Modal open title={`${sp.name} 삭제`} onClose={close} onConfirm={run} width={460}
      footer={<><Button variant="ghost" onClick={close}>취소</Button><Button variant="danger" onClick={run}>삭제</Button></>}>
      <p style={{ margin: '0 0 12px' }}>이 스프린트에 속한 노드 {count}개를 어떻게 할까요?</p>
      <SegmentedControl label="노드 처리" value={how} onChange={setHow}
        items={[['keep', '일정 그대로'], ['next', '다음 스프린트로'], ['backlog', '백로그로']]} />
      <p style={{ margin: '10px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>
        {how === 'keep' ? '노드 일정은 그대로 두고 스프린트만 지웁니다.' : how === 'next' ? '시작일을 다음 스프린트 시작으로 옮깁니다(길이 유지).' : '노드 일정을 비워 백로그로 보냅니다.'}
      </p>
    </Modal>
  )
}
