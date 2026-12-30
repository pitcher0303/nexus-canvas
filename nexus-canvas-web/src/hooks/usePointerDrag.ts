// 마우스(포인터) 끌기 하나로 통일 (HTML5 드래그 앤 드롭 사용 안 함, docs/nexus-canvas-web/old/react-spec/00-overview.md 원칙 7)
// 복제본 고스트 · 대상 강조(data-drop-target) · 가장자리 자동 스크롤 · 끌고 난 직후 클릭 무시
import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'

export interface DropTarget<D> { el: HTMLElement; data: D }

export interface PointerDragOptions<P, D> {
  /** 포인터 아래의 놓을 대상 찾기. 없으면 null */
  findTarget: (x: number, y: number, payload: P) => DropTarget<D> | null
  onDrop: (payload: P, target: DropTarget<D> | null, at: { x: number; y: number }) => void
  /** 끌기 중 매번 (간트 막대처럼 고스트 대신 직접 움직일 때) */
  onMove?: (payload: P, dx: number, dy: number) => void
  /** 이만큼(px) 움직여야 끌기로 본다. 그 전에 놓으면 그냥 클릭 */
  threshold?: number
  /** 가장자리 자동 스크롤할 영역 */
  scroller?: () => HTMLElement | null
  /** false면 복제본을 띄우지 않는다 */
  ghost?: boolean
  /** 끌기를 시작했을 때 / 놓거나 취소해 끝났을 때 (다른 사람에게 "이동 중"을 알리는 데 쓴다) */
  onStart?: (payload: P) => void
  onEnd?: (payload: P) => void
}

const EDGE = 40, SPEED = 14

export function usePointerDrag<P, D>(opts: PointerDragOptions<P, D>) {
  const optsRef = useRef(opts)
  useEffect(() => { optsRef.current = opts })

  return (e: ReactPointerEvent<HTMLElement>, payload: P) => {
    if (e.button !== 0) return
    const source = e.currentTarget
    const sx = e.clientX, sy = e.clientY
    const rect = source.getBoundingClientRect()
    let dragging = false, ghost: HTMLElement | null = null, target: DropTarget<D> | null = null
    let x = sx, y = sy, raf = 0

    const begin = () => {
      dragging = true
      optsRef.current.onStart?.(payload)
      document.body.dataset.dragging = 'drag'
      source.dataset.dragSource = ''
      if (optsRef.current.ghost === false) return
      ghost = source.cloneNode(true) as HTMLElement
      Object.assign(ghost.style, {
        position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, margin: '0',
        pointerEvents: 'none', zIndex: '500', opacity: '.92', boxShadow: 'var(--sh-3)', transform: 'rotate(1.5deg)',
      })
      ghost.removeAttribute('data-drag-source')
      document.body.appendChild(ghost)
    }

    const setTarget = (next: DropTarget<D> | null) => {
      if (target?.el === next?.el) { target = next; return }
      target?.el.removeAttribute('data-drop-target')
      next?.el.setAttribute('data-drop-target', '')
      target = next
    }

    // 가장자리에 머무는 동안 계속 스크롤
    const autoScroll = () => {
      const sc = optsRef.current.scroller?.()
      if (sc && dragging) {
        const r = sc.getBoundingClientRect()
        const dx = x < r.left + EDGE ? -SPEED : x > r.right - EDGE ? SPEED : 0
        const dy = y < r.top + EDGE ? -SPEED : y > r.bottom - EDGE ? SPEED : 0
        if (dx || dy) { sc.scrollBy(dx, dy); setTarget(optsRef.current.findTarget(x, y, payload)) }
      }
      raf = requestAnimationFrame(autoScroll)
    }

    const move = (ev: PointerEvent) => {
      x = ev.clientX; y = ev.clientY
      if (!dragging) {
        if (Math.hypot(x - sx, y - sy) < (optsRef.current.threshold ?? 6)) return
        begin()
        raf = requestAnimationFrame(autoScroll)
      }
      if (ghost) ghost.style.translate = `${x - sx}px ${y - sy}px`
      optsRef.current.onMove?.(payload, x - sx, y - sy)
      setTarget(optsRef.current.findTarget(x, y, payload))
    }

    const end = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      cancelAnimationFrame(raf)
      if (!dragging) return
      ghost?.remove()
      delete document.body.dataset.dragging
      delete source.dataset.dragSource
      const dropped = target
      setTarget(null)
      // 끌기 직후 따라오는 click은 무시 (카드가 열리지 않게)
      const swallow = (ce: MouseEvent) => { ce.stopPropagation(); ce.preventDefault() }
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
      if (ev.type === 'pointerup') optsRef.current.onDrop(payload, dropped, { x, y })
      optsRef.current.onEnd?.(payload)
    }

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }
}

/** 포인터 아래에서 selector에 맞는 가장 가까운 요소 (고스트는 pointer-events: none 이라 무시됨) */
export function elementAt(x: number, y: number, selector: string): HTMLElement | null {
  return (document.elementFromPoint(x, y)?.closest(selector) as HTMLElement | null) ?? null
}
