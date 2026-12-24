// 호버 안내 등록부 (목업 js/tip.js). 요소 → 안내 내용. 버튼은 data-hint="제목|설명" 으로도 된다
import { useEffect, useState, type RefObject } from 'react'

export interface Hint {
  title?: string
  desc?: string
  /** [동작, 설명] 예: ['우클릭', '메뉴'] */
  keys?: (readonly [string, string])[]
}

const registry = new WeakMap<Element, Hint>()

/** ActionHint 내부용: ref 요소에 안내를 붙인다 */
export function useActionHint(ref: RefObject<Element | null>, hint: Hint | null) {
  useEffect(() => {
    const el = ref.current
    if (!el || !hint) return
    registry.set(el, hint)
    return () => { registry.delete(el) }
  }, [ref, hint])
}

/** 콜백 ref 버전: 돌려준 함수를 요소의 ref에 넣으면 안내가 붙는다 (createElement로 그릴 때) */
export function useHintRef(hint: Hint | null) {
  const [el, setEl] = useState<Element | null>(null)
  useEffect(() => {
    if (!el || !hint) return
    registry.set(el, hint)
    return () => { registry.delete(el) }
  }, [el, hint])
  return setEl
}

/** 마우스 아래 요소에서 가장 가까운 안내를 찾는다 */
export function findHint(target: Element | null): { el: Element; hint: Hint } | null {
  for (let el = target; el; el = el.parentElement) {
    const reg = registry.get(el)
    if (reg) return { el, hint: reg }
    const raw = el.getAttribute('data-hint')
    if (raw) {
      const [title, desc] = raw.split('|')
      return { el, hint: { title, desc } }
    }
  }
  return null
}

/** 자주 쓰는 동작 이름 */
export const HINT_KEYS = { open: ['클릭', '상세'], menu: ['우클릭', '메뉴'] } as const
