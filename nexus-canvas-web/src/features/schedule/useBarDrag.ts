// 간트 막대 끌기: 가운데 = 일정 이동(하위 함께), 오른쪽 끝 = 마감 변경. 하루 폭 단위로 맞춘다
import { useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Node } from '@/domain/types'
import { presenceDragEnd, presenceDragStart } from '@/shared/presenceSignal'
import { shiftDay } from './ganttRange'

export interface BarDrag { id: string; mode: 'move' | 'end'; days: number; ids: Set<string> }

export function useBarDrag(dayWidth: number, onCommit: (node: Node, mode: 'move' | 'end', days: number) => void, familyOf: (id: string) => string[]) {
  const [drag, setDrag] = useState<BarDrag | null>(null)
  const start = (e: ReactPointerEvent<HTMLElement>, node: Node, mode: 'move' | 'end') => {
    if (e.button !== 0) return
    e.stopPropagation()
    const sx = e.clientX
    let days = 0, moved = false
    const ids = new Set(mode === 'move' ? [node.id, ...familyOf(node.id)] : [node.id])
    const move = (ev: PointerEvent) => {
      if (!moved && Math.abs(ev.clientX - sx) < 4) return
      if (!moved) { moved = true; document.body.dataset.dragging = 'bar'; presenceDragStart(node.spaceId, node.id) }
      const d = Math.round((ev.clientX - sx) / dayWidth)
      if (mode === 'end' && node.start && node.due) days = Math.max(d, -((Date.parse(node.due) - Date.parse(node.start)) / 864e5))
      else days = d
      setDrag({ id: node.id, mode, days, ids })
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      delete document.body.dataset.dragging
      setDrag(null)
      if (!moved) return
      presenceDragEnd(node.id)
      // 끌고 난 뒤의 클릭(미리보기 열기)은 무시
      const swallow = (ce: MouseEvent) => { ce.stopPropagation(); ce.preventDefault() }
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
      if (days) onCommit(node, mode, days)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  /** 끄는 중이면 보여 줄 기간 */
  const preview = (n: Node): [string | null, string | null] => {
    if (!drag || !drag.ids.has(n.id) || !drag.days) return [n.start, n.due]
    if (drag.mode === 'end') return [n.start, n.due && shiftDay(n.due, drag.days)]
    return [n.start && shiftDay(n.start, drag.days), n.due && shiftDay(n.due, drag.days)]
  }
  return { drag, start, preview }
}
