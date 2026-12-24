// ActionHint: 감싼 요소에 마우스를 올리면 0.35초 뒤 할 수 있는 일을 보여 준다. HintHost는 RootLayout에 하나
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { findHint, useActionHint, type Hint } from './hint'
import s from './ActionHint.module.css'

export function ActionHint({ hint, children }: { hint: Hint; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  useActionHint(ref, hint)
  return <span ref={ref} className={s.wrap}>{children}</span>
}

/** 지나가기만 해도 뜨지 않게 조금 기다린다 */
const DELAY = 600
/** 이보다 넓은 요소(카드·행)는 가운데가 아니라 왼쪽 아래에 붙인다 */
const WIDE = 220
const GAP = 8

type Box = { left: number; right: number; top: number; bottom: number; width: number }

/** 기준 요소 위치. display: contents 감싸개는 크기가 없으므로 자식들을 합친다 */
function anchorBox(el: Element): Box {
  const r = el.getBoundingClientRect()
  if (r.width || r.height || !el.children.length) return r
  const rs = [...el.children].map((c) => c.getBoundingClientRect())
  const left = Math.min(...rs.map((x) => x.left)), right = Math.max(...rs.map((x) => x.right))
  return { left, right, top: Math.min(...rs.map((x) => x.top)), bottom: Math.max(...rs.map((x) => x.bottom)), width: right - left }
}

export function HintHost() {
  const [shown, setShown] = useState<{ hint: Hint; box: Box } | null>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let timer = 0
    let current: Element | null = null
    const hide = () => { clearTimeout(timer); current = null; setShown(null) }
    const onOver = (e: MouseEvent) => {
      const found = findHint(e.target as Element)
      if (found?.el === current) return
      hide()
      // 크기 조절·끌기 중에는 띄우지 않는다
      if (!found || document.body.dataset.dragging) return
      current = found.el
      const el = found.el
      timer = window.setTimeout(() => { if (el.isConnected) setShown({ hint: found.hint, box: anchorBox(el) }) }, DELAY)
    }
    document.addEventListener('mouseover', onOver)
    const evs = ['mousedown', 'scroll', 'contextmenu', 'keydown'] as const
    evs.forEach((ev) => document.addEventListener(ev, hide, true))
    return () => {
      clearTimeout(timer)
      document.removeEventListener('mouseover', onOver)
      evs.forEach((ev) => document.removeEventListener(ev, hide, true))
    }
  }, [])
  // 요소 아래 가장자리에 붙인다(아래 공간이 없으면 위). 작은 요소는 가운데, 넓은 요소는 왼쪽. 화살표는 요소를 가리킨다
  useLayoutEffect(() => {
    const el = tipRef.current
    if (!el || !shown) return
    const b = shown.box
    const { width, height } = el.getBoundingClientRect()
    const below = b.bottom + GAP + height <= innerHeight - 4 || b.top - GAP - height < 4
    const wide = b.width > WIDE
    const target = wide ? b.left + 12 : b.left + b.width / 2 - width / 2
    const left = Math.max(8, Math.min(target, innerWidth - width - 8))
    // 화살표 위치: 작은 요소는 요소 가운데, 넓은 요소는 툴팁 왼쪽 근처
    const arrow = wide ? Math.min(20, width - 14) : Math.max(10, Math.min(b.left + b.width / 2 - left, width - 10))
    el.style.left = `${left}px`
    el.style.top = `${below ? b.bottom + GAP : b.top - GAP - height}px`
    el.dataset.place = below ? 'below' : 'above'
    el.style.setProperty('--ax', `${arrow}px`)
  }, [shown])
  if (!shown) return null
  const { title, desc, keys } = shown.hint
  return createPortal(
    <div ref={tipRef} className={s.tip} role="tooltip">
      {title && <b>{title}</b>}
      {desc && <span>{desc}</span>}
      {keys && <div className={s.keys}>{keys.map(([k, v]) => <span key={k}><kbd>{k}</kbd>{v}</span>)}</div>}
    </div>,
    document.body,
  )
}
