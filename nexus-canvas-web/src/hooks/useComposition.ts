// 한글 조합 중 Enter 무시 (모든 입력창 공통, docs/nexus-canvas-web/old/react-spec/10-hooks-stores.md)
import type { KeyboardEvent } from 'react'

/** 조합(IME) 중인 키 입력인지. keyCode 229는 일부 브라우저가 조합 중에 보내는 값 */
export function isComposing(e: KeyboardEvent) {
  return e.nativeEvent.isComposing || e.keyCode === 229
}

/**
 * onKeyDown 처리기를 만든다. 조합 중이 아닐 때 Enter(Shift 없이)만 onEnter를 부른다.
 * 기존 onKeyDown이 있으면 먼저 부른다.
 */
export function useComposition<T extends Element>(onEnter?: (e: KeyboardEvent<T>) => void, onKeyDown?: (e: KeyboardEvent<T>) => void) {
  return (e: KeyboardEvent<T>) => {
    onKeyDown?.(e)
    if (!onEnter || e.defaultPrevented || e.key !== 'Enter' || e.shiftKey || isComposing(e)) return
    e.preventDefault()
    onEnter(e)
  }
}
