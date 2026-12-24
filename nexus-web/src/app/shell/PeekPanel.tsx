// PeekPanel: 오른쪽 미리보기 (노드 / Todo). 왼쪽 손잡이로 너비 조절(380~화면-240), Esc·바깥 누르기로 닫기
import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { IconButton } from '@/design/Button'
import { NodePeek } from '@/features/node/NodePeek'
import { TodoPeek } from '@/features/todo/TodoPeek'
import { useSplitWidth } from '@/hooks/useSplitter'
import { Splitter } from '@/shared/Splitter'
import { useUiStore } from '@/stores/ui'
import s from './PeekPanel.module.css'

/** 다른 층(모달·메뉴·토스트)이 열려 있거나 그 안을 눌렀으면 미리보기를 닫지 않는다 */
const KEEP = '[role=dialog], [role=menu], [role=status], [data-peek-keep]'

export function PeekPanel() {
  const peek = useUiStore((st) => st.peek)
  const close = useUiStore((st) => st.closePeek)
  const ref = useRef<HTMLElement>(null)
  const width = useSplitWidth('peek', 460)
  useEffect(() => {
    if (!peek) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Element
      if (ref.current?.contains(t) || t.closest?.(KEEP) || t.closest?.('[data-node], [data-todo]')) return
      close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role=dialog], [role=menu]')) close()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [peek, close])
  if (!peek) return null
  return (
    <aside ref={ref} className={s.panel} style={{ width: Math.min(width, innerWidth - 240) }} aria-label={peek.kind === 'node' ? '노드 미리보기' : 'Todo 미리보기'}>
      <Splitter storageKey="peek" defaultWidth={460} min={380} max={Math.max(380, innerWidth - 240)} />
      <div className={s.body} key={`${peek.kind}:${peek.id}`}>
        <IconButton icon={X} label="닫기|Esc" className={s.close} onClick={close} />
        {peek.kind === 'node' ? <NodePeek nodeId={peek.id} /> : <TodoPeek todoId={peek.id} />}
      </div>
    </aside>
  )
}
