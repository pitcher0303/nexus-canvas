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

const DELAY = 350

export function HintHost() {
  const [shown, setShown] = useState<{ hint: Hint; x: number; y: number } | null>(null)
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
      const { clientX: x, clientY: y } = e
      timer = window.setTimeout(() => setShown({ hint: found.hint, x, y }), DELAY)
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
  // 마우스 오른쪽 아래에 두고, 화면 밖이면 위로 올린다
  useLayoutEffect(() => {
    const el = tipRef.current
    if (!el || !shown) return
    const { width, height } = el.getBoundingClientRect()
    el.style.left = `${Math.max(8, Math.min(shown.x + 14, innerWidth - width - 8))}px`
    el.style.top = `${shown.y + 18 + height > innerHeight ? shown.y - height - 12 : shown.y + 18}px`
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
