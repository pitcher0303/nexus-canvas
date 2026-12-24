// Select: 상단 스페이스 전환과 같은 모양의 드롭다운. 쓰는 법은 네이티브 <select>와 같다
//   <Select aria-label="마감" value={v} onChange={(e) => set(e.target.value)}><option value="">전체</option>…</Select>
// 키보드: ↓/Enter/Space 열기 · ↑↓ 이동 · Home/End · Enter 고르기 · Esc/Tab 닫기 · 글자 입력으로 찾아가기
import { Check, ChevronDown } from 'lucide-react'
import { Children, isValidElement, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from './cx'
import s from './Select.module.css'

interface Opt { value: string; label: ReactNode; text: string; disabled?: boolean }
type OptionEl = ReactElement<{ value?: string | number; children?: ReactNode; disabled?: boolean }>

/** <option> 자식들을 펼쳐 읽는다 (배열·Fragment 안의 것도) */
function readOptions(children: ReactNode): Opt[] {
  const out: Opt[] = []
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return
    const el = c as OptionEl
    if (el.type === 'option') {
      const text = Children.toArray(el.props.children).join('')
      out.push({ value: String(el.props.value ?? text), label: el.props.children, text, disabled: el.props.disabled })
    } else out.push(...readOptions(el.props.children))
  })
  return out
}

export interface SelectProps {
  value?: string | number
  onChange?: (e: { target: { value: string } }) => void
  children?: ReactNode
  disabled?: boolean
  className?: string
  style?: CSSProperties
  title?: string
  'aria-label'?: string
}

export function Select({ value, onChange, children, disabled, className, style, title, 'aria-label': label }: SelectProps) {
  const opts = readOptions(children)
  const cur = String(value ?? '')
  const selected = opts.find((o) => o.value === cur) ?? opts[0]
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [pos, setPos] = useState<CSSProperties>({})
  const btn = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLUListElement>(null)
  const typed = useRef({ text: '', at: 0 })
  const listId = useId()

  const show = () => {
    if (disabled) return
    const r = btn.current?.getBoundingClientRect()
    // 화면 기준(fixed)으로 띄워 대화상자·스크롤 영역에 잘리지 않게. 아래 공간이 모자라면 위로
    if (r) {
      const below = innerHeight - r.bottom
      setPos(below < 220 && r.top > below
        ? { left: r.left, bottom: innerHeight - r.top + 4, minWidth: r.width }
        : { left: r.left, top: r.bottom + 4, minWidth: r.width })
    }
    setActive(Math.max(0, opts.findIndex((o) => o.value === selected?.value)))
    setOpen(true)
  }
  const close = (focus = true) => { setOpen(false); if (focus) btn.current?.focus() }
  const pick = (o: Opt | undefined) => {
    if (!o || o.disabled) return
    close()
    if (o.value !== cur) onChange?.({ target: { value: o.value } })
  }

  // 바깥을 누르거나 화면이 스크롤·크기 변경되면 닫는다
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => { const t = e.target as Node; if (!btn.current?.contains(t) && !pop.current?.contains(t)) setOpen(false) }
    const away = (e: Event) => { if (!pop.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', out)
    window.addEventListener('scroll', away, true); window.addEventListener('resize', away)
    return () => { document.removeEventListener('pointerdown', out); window.removeEventListener('scroll', away, true); window.removeEventListener('resize', away) }
  }, [open])
  useEffect(() => { if (open) pop.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView?.({ block: 'nearest' }) }, [open, active])

  const step = (from: number, d: number) => {
    for (let i = 1; i <= opts.length; i++) { const j = (from + d * i + opts.length) % opts.length; if (!opts[j]!.disabled) return j }
    return from
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show() }
      return
    }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() }
    else if (e.key === 'Tab') close(false)
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => step(a, 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => step(a, -1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(step(-1, 1)) }
    else if (e.key === 'End') { e.preventDefault(); setActive(step(opts.length, -1)) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(opts[active]) }
    else if (e.key.length === 1) {
      // 글자 입력: 0.7초 안에 이어 친 글자로 시작하는 항목으로
      const now = Date.now(), t = typed.current
      t.text = now - t.at < 700 ? t.text + e.key.toLowerCase() : e.key.toLowerCase(); t.at = now
      const hit = opts.findIndex((o) => !o.disabled && o.text.toLowerCase().startsWith(t.text))
      if (hit >= 0) setActive(hit)
    }
  }

  return (
    <>
      <button ref={btn} type="button" role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined} disabled={disabled} title={title}
        className={cx(s.select, className)} style={style} onClick={() => (open ? close() : show())} onKeyDown={onKeyDown}>
        <span className={s.value}>{selected?.label}</span><ChevronDown size={14} className={s.chev} />
      </button>
      {open && createPortal(
        // data-peek-keep: 노드 미리보기 패널 안에서 열어도 패널 바깥 클릭으로 보지 않게
        <ul ref={pop} id={listId} role="listbox" aria-label={label} className={s.pop} style={pos} data-peek-keep="true">
          {opts.map((o, i) => (
            <li key={`${o.value}-${i}`} id={`${listId}-${i}`} data-i={i} role="option" aria-selected={o.value === selected?.value} aria-disabled={o.disabled || undefined}
              className={cx(s.item, i === active && s.active, o.value === selected?.value && s.on)}
              onPointerEnter={() => setActive(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(o)}>
              <span>{o.label}</span>{o.value === selected?.value && <Check size={14} className={s.check} />}
            </li>
          ))}
        </ul>, document.body)}
    </>
  )
}
