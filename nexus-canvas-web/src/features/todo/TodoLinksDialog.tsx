// TodoLinksDialog: NodePicker로 연결 노드 일괄 편집
import { useState } from 'react'
import { Button } from '@/design/Button'
import { Modal } from '@/design/Modal'
import { useFocuses } from '@/domain/api'
import { NodePicker } from '../node/NodePicker'
import { useTodoActions } from './useTodoActions'

export function TodoLinksDialog({ todoId, onClose }: { todoId: string; onClose: () => void }) {
  const todo = (useFocuses().data ?? []).find((t) => t.id === todoId)
  const actions = useTodoActions()
  const [ids, setIds] = useState<string[] | null>(null)
  if (!todo) return null
  const value = ids ?? todo.nodeIds
  const save = async () => { await actions.setLinks(todoId, value); onClose() }
  return (
    <Modal open title="연결 노드 편집" onClose={onClose} onConfirm={save} width={520}
      footer={<><Button variant="ghost" onClick={onClose}>취소</Button><Button variant="primary" onClick={save}>저장</Button></>}>
      <p style={{ margin: '0 0 12px' }}>{todo.title}</p>
      <NodePicker value={value} onChange={setIds} />
    </Modal>
  )
}
