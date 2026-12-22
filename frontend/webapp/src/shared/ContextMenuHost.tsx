// 컨텍스트 메뉴 그리기. 바깥 누르기·Esc·창 전환이면 닫힌다. ↑↓로 항목 이동
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '@/design/cx'
import { useContextMenuStore } from './contextMenu'
import s from './ContextMenu.module.css'

export function ContextMenuHost() {
  const { menu, close } = useContextMenuStore()
  const ref = useRef<HTMLDivElement>(null)
  // 화면 밖으로 나가지 않게 실제 크기를 재서 자리를 옮긴다 (그리기 전에 DOM만 고침)
  useLayoutEffect(() => {
    const el = ref.current
    if (!menu || !el) return
    const { width, height } = el.getBoundingClientRect()
    el.style.left = `${Math.max(8, Math.min(menu.x, innerWidth - width - 8))}px`
    el.style.top = `${Math.max(8, Math.min(menu.y, innerHeight - height - 8))}px`
    el.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
  }, [menu])
  useEffect(() => {
    if (!menu) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) close() }
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', onDown, true)
    document.addEventListener('keydown', onKey)
    window.addEventListener('blur', close)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', onDown, true)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('blur', close)
      window.removeEventListener('resize', close)
    }
  }, [menu, close])
  if (!menu) return null
  // ↑↓: 사용할 수 있는 항목 사이를 돈다
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const btns = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
    const i = btns.indexOf(document.activeElement as HTMLButtonElement)
    const next = e.key === 'ArrowDown' ? (i + 1) % btns.length : (i - 1 + btns.length) % btns.length
    btns[next]?.focus()
  }
  return createPortal(
    <div ref={ref} className={s.menu} role="menu" aria-label={menu.title} style={{ left: menu.x, top: menu.y }}
      onKeyDown={onKeyDown} onContextMenu={(e) => e.preventDefault()}>
      {menu.title && <div className={s.head}>{menu.title}</div>}
      {menu.items.map((it, i) => it === 'separator'
        ? <div key={i} className={s.sep} role="separator" />
        : (
          <button key={i} type="button" role="menuitem" disabled={it.disabled} className={cx(s.item, it.danger && s.danger)}
            onClick={() => { close(); it.run() }}>
            <it.icon size={15} /><span className={s.label}>{it.label}</span>{it.kbd && <kbd>{it.kbd}</kbd>}
          </button>
        ))}
    </div>,
    document.body,
  )
}
