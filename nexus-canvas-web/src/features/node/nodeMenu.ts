// NodeContextMenu 항목 (docs/nexus-canvas-web/old/react-spec/04-node.md). 노드가 보이는 모든 곳이 같은 메뉴를 쓴다
import { ArrowDownToLine, ArrowUpToLine, CalendarRange, CircleCheck, Copy, CornerDownRight, ExternalLink, FolderTree, ListPlus, MessagesSquare, Move, Pin, PinOff, RotateCcw, Trash2 } from 'lucide-react'
import type { Node, Space } from '@/domain/types'
import { isDone, rootOf } from '@/domain/nodeRules'
import type { MenuItem } from '@/shared/contextMenu'
import { copyText } from '@/shared/copyText'
import type { NodeActions } from './useNodeActions'

export function nodeMenuItems(a: NodeActions, node: Node, space: Space, nodes: Node[], familyFocus: string | null): MenuItem[] {
  const done = isDone(space, node)
  const root = rootOf(nodes, node.id)
  const pinned = !!root && familyFocus === root.id
  return [
    { icon: ExternalLink, label: '노드 상세', kbd: 'Enter', run: () => a.open(node.id) },
    { icon: MessagesSquare, label: '노드 스레드 열기', run: () => a.openThread(node.id) },
    { icon: ListPlus, label: 'Todo로 추가…', run: () => a.addTodo(node.id, node.title) },
    { icon: CalendarRange, label: '기간 편집', run: () => a.editPeriod(node.id) },
    { icon: Copy, label: 'ID 복사', run: () => copyText(node.key, `${node.key} 복사했어요`) },
    done
      ? { icon: RotateCcw, label: '다시 열기', run: () => void a.toggleDone(node.id) }
      : { icon: CircleCheck, label: '완료로 표시', run: () => void a.toggleDone(node.id) },
    { icon: pinned ? PinOff : Pin, label: pinned ? `${root!.key} 가족 강조 해제` : `${root?.key ?? node.key} 가족 강조 고정`, run: () => void a.toggleFamilyFocus(node.id) },
    'separator',
    { icon: CornerDownRight, label: '하위 노드 추가', run: () => a.addChild(node.id) },
    { icon: ArrowUpToLine, label: '위에 노드 추가', run: () => a.addSibling(node.id, false) },
    { icon: ArrowDownToLine, label: '아래에 노드 추가', run: () => a.addSibling(node.id, true) },
    { icon: Move, label: '상위 노드 바꾸기…', run: () => a.openMove(node.id) },
    { icon: FolderTree, label: '새 상위 노드로 묶기', run: () => a.wrapInParent(node.id) },
    // 삭제: 하위는 한 단계 위로 올라간다. 되돌리기 토스트와 스페이스 휴지통에서 되살린다 (1개월 뒤 영구 삭제)
    ...(space.archived ? [] : ['separator' as const, { icon: Trash2, label: '노드 삭제', danger: true, run: () => void a.remove(node.id) }]),
  ]
}
