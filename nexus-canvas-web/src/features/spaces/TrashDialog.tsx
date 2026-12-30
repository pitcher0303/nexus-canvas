// TrashDialog: 스페이스 휴지통. 삭제한 노드를 되살린다 (1개월이 지나면 서버가 영구 삭제한다)
import { useQuery } from '@tanstack/react-query'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/design/Button'
import { EmptyState } from '@/design/display'
import { Modal } from '@/design/Modal'
import { api, qk } from '@/domain/api'
import type { Space } from '@/domain/types'
import { fromNode, type NodeDto } from '@/domain/wire'
import { useNodeActions } from '@/features/node/useNodeActions'
import s from './spaces.module.css'

export function TrashDialog({ space, onClose }: { space: Space; onClose: () => void }) {
  const actions = useNodeActions()
  const list = useQuery({
    queryKey: qk.deletedNodes(space.id),
    queryFn: () => api<NodeDto[]>(`/spaces/${space.id}/nodes/deleted`).then((l) => l.map(fromNode)),
  })
  const nodes = list.data ?? []
  return (
    <Modal open title={`${space.key} 휴지통`} onClose={onClose} width={520}
      footer={<Button variant="ghost" onClick={onClose}>닫기</Button>}>
      <p className={s.none}>삭제한 노드는 1개월 동안 여기 남아요. 되살리면 원래 상위 아래 원래 자리로 돌아가고, 상위도 지워졌으면 루트 노드가 돼요.</p>
      {list.isLoading ? <EmptyState text="불러오는 중…" /> : nodes.length ? nodes.map((n) => (
        <div key={n.id} className={s.trashRow}>
          <b>{n.key}</b><span>{n.title}</span>
          <Button size="sm" icon={RotateCcw} disabled={!!space.archived} onClick={() => void actions.restore(n.id, space.id)}>되살리기</Button>
        </div>
      )) : <EmptyState text="휴지통이 비어 있어요" />}
    </Modal>
  )
}
