// NodeMoveDialog: 노드의 상위 바꾸기. 같은 스페이스의 노드를 트리로 보여 주고 하나를 고르면 그 노드의 마지막 하위로 옮긴다
import { Check } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/design/Button'
import { cx } from '@/design/cx'
import { SearchInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { useAllNodes } from '@/domain/api'
import { ancestorsOf, descendantsOf, rootsOf } from '@/domain/nodeRules'
import { useNodeActions } from './useNodeActions'
import s from './NodeMoveDialog.module.css'
/** 루트 노드로 올리는 선택지의 값 */
const ROOT = ''
export function NodeMoveDialog({ nodeId, onClose }: { nodeId: string; onClose: () => void }) {
  const actions = useNodeActions()
  const all = useAllNodes()
  const node = all.find((n) => n.id === nodeId)
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<string | null>(null)
  if (!node) return null
  const spaceNodes = all.filter((n) => n.spaceId === node.spaceId)
  const blocked = new Set([node.id, ...descendantsOf(spaceNodes, node.id).map((d) => d.id)])
  const query = q.trim().toLowerCase()
  const rows = rootsOf(spaceNodes, node.spaceId).flatMap((r) => [r, ...descendantsOf(spaceNodes, r.id)])
    .filter((n) => !query || n.key.toLowerCase().includes(query) || n.title.toLowerCase().includes(query))
  const canRoot = node.parentId !== null
  const same = picked === node.parentId   // 이미 그 상위 아래에 있다
  const save = async () => {
    if (picked === null || same) return
    onClose()
    await actions.moveUnder(node.id, picked === ROOT ? null : picked)
  }
  return (
    <Modal open title="상위 노드 바꾸기" onClose={onClose} onConfirm={save} width={520}
      footer={<><Button variant="ghost" onClick={onClose}>취소</Button><Button variant="primary" disabled={picked === null || same} onClick={save}>옮기기</Button></>}>
      <p className={s.lead}><b>{node.key}</b> {node.title}<br />을(를) 어느 노드의 하위로 옮길까요? 선택한 노드의 맨 뒤에 들어가요.</p>
      <SearchInput placeholder="노드 번호나 제목으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="노드 찾기" />
      <div className={s.list} role="listbox" aria-label="상위가 될 노드">
        {canRoot && (
          <div role="option" aria-selected={picked === ROOT} tabIndex={0} className={cx(s.opt, picked === ROOT && s.on)}
            onClick={() => setPicked(ROOT)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPicked(ROOT) } }}>
            <span className={s.mark}>{picked === ROOT && <Check size={12} />}</span><span className={s.title}>루트 노드로 (상위 없음)</span>
          </div>
        )}
        {rows.map((n) => {
          const off = blocked.has(n.id), on = picked === n.id
          return (
            <div key={n.id} role="option" aria-selected={on} aria-disabled={off} tabIndex={off ? -1 : 0} className={cx(s.opt, on && s.on, off && s.off)}
              style={{ paddingLeft: 8 + (query ? 0 : ancestorsOf(spaceNodes, n.id).length * 16) }}
              data-hint={off ? '자기 자신과 자기 하위로는 옮길 수 없어요' : undefined}
              onClick={() => { if (!off) setPicked(n.id) }} onKeyDown={(e) => { if (!off && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setPicked(n.id) } }}>
              <span className={s.mark}>{on && <Check size={12} />}</span><b>{n.key}</b><span className={s.title}>{n.title}</span>
              {n.id === node.parentId && <small>현재 상위</small>}
            </div>
          )
        })}
        {!rows.length && <p className={s.empty}>맞는 노드가 없어요</p>}
      </div>
    </Modal>
  )
}
