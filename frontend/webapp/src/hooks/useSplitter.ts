// 좌우 분할 너비 (목업 js/splitter.js). 너비는 "오른쪽 영역" 기준: 감싸는 요소의 오른쪽 끝 - 마우스 x
import { useState, type PointerEvent } from 'react'
import { useUiStore } from '@/stores/ui'

/** 저장된 너비 읽기 (오른쪽 영역 width에 쓴다) */
export function useSplitWidth(key: string, def: number) {
  return useUiStore((s) => s.splits[key]) ?? def
}

export function useSplitter(key: string, def: number, min: number, max: number) {
  const width = useSplitWidth(key, def)
  const setSplit = useUiStore((s) => s.setSplit)
  const [active, setActive] = useState(false)
  const [right, setRight] = useState(0)

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    // 손잡이(.grip)의 부모가 두 영역을 감싸는 요소
    const wrap = e.currentTarget.parentElement?.parentElement
    setRight(wrap?.getBoundingClientRect().right ?? innerWidth)
    e.currentTarget.setPointerCapture(e.pointerId)
    document.body.dataset.dragging = 'resize'
    setActive(true)
  }
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!active) return
    setSplit(key, Math.round(Math.min(max, Math.max(min, right - e.clientX))))
  }
  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    if (!active) return
    e.currentTarget.releasePointerCapture(e.pointerId)
    delete document.body.dataset.dragging
    setActive(false)
  }
  /** 두 번 누르면 기본 너비로 */
  const onDoubleClick = () => setSplit(key, null)

  return { width, active, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onDoubleClick } }
}
