// 간트 막대 끌기: 가운데 = 일정 이동(하위 함께), 왼쪽 끝 = 시작 변경, 오른쪽 끝 = 마감 변경. 하루 폭 단위로 맞춘다
import { useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Node } from '@/domain/types'
import { presenceDragEnd, presenceDragStart } from '@/shared/presenceSignal'
import { shiftDay } from './ganttRange'

export type BarMode = 'move' | 'start' | 'end'
export interface BarDrag { id: string; mode: BarMode; days: number; ids: Set<string> }

/** 끝을 끌 때 움직일 수 있는 날 수: 시작은 마감을, 마감은 시작을 넘지 못한다 (하루짜리까지 줄일 수 있다) */
export function clampEdge(mode: BarMode, d: number, start: string | null, due: string | null): number {
  if (mode === 'move' || !start || !due) return d
  const len = Math.round((Date.parse(due) - Date.parse(start)) / 864e5)
  return mode === 'end' ? Math.max(d, -len) : Math.min(d, len)
}

/** 끄는 중이면 보여 줄 기간 */
export function previewPeriod(n: Pick<Node, 'start' | 'due'>, mode: BarMode, days: number): [string | null, string | null] {
  if (mode === 'end') return [n.start, n.due && shiftDay(n.due, days)]
  if (mode === 'start') return [n.start && shiftDay(n.start, days), n.due]
  return [n.start && shiftDay(n.start, days), n.due && shiftDay(n.due, days)]
}

export function useBarDrag(dayWidth: number, onCommit: (node: Node, mode: BarMode, days: number) => void, familyOf: (id: string) => string[]) {
  const [drag, setDrag] = useState<BarDrag | null>(null)
  const start = (e: ReactPointerEvent<HTMLElement>, node: Node, mode: BarMode) => {
    if (e.button !== 0) return
    e.stopPropagation()
    const sx = e.clientX
    let days = 0, moved = false
    const ids = new Set(mode === 'move' ? [node.id, ...familyOf(node.id)] : [node.id])
    const move = (ev: PointerEvent) => {
      if (!moved && Math.abs(ev.clientX - sx) < 4) return
      if (!moved) { moved = true; document.body.dataset.dragging = mode === 'move' ? 'bar' : 'edge'; presenceDragStart(node.spaceId, node.id) }
      days = clampEdge(mode, Math.round((ev.clientX - sx) / dayWidth), node.start, node.due)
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
  const preview = (n: Node): [string | null, string | null] =>
    !drag || !drag.ids.has(n.id) || !drag.days ? [n.start, n.due] : previewPeriod(n, drag.mode, drag.days)
  return { drag, start, preview }
}
