// DateInput: 네이티브 <input type="date"> 대신 앱 모양의 달력. 쓰는 법은 같다 (value = 'YYYY-MM-DD', onChange의 e.target.value)
// 입력창을 누르거나 ↓를 누르면 달력이 열리고, 'YYYY-MM-DD'를 직접 쳐도 된다. Esc로 닫는다
import { addDays, addMonths, format, isValid, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from './Button'
import { cx } from './cx'
import s from './DatePicker.module.css'

export interface DateInputProps {
  value?: string
  defaultValue?: string
  onChange?: (e: { target: { value: string } }) => void
  min?: string
  disabled?: boolean
  className?: string
  style?: CSSProperties
  'aria-label'?: string
}

const iso = (d: Date) => format(d, 'yyyy-MM-dd')
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && isValid(parseISO(v))
const POP_W = 252, POP_H = 310

export function DateInput({ value, defaultValue = '', onChange, min, disabled, className, style, 'aria-label': label }: DateInputProps) {
  const [inner, setInner] = useState(defaultValue)
  const current = value ?? inner
  // 치는 중인 글자. null이면 value를 그대로 보인다
  const [draft, setDraft] = useState<string | null>(null)
  const [pos, setPos] = useState<CSSProperties | null>(null)
  const [month, setMonth] = useState(() => new Date())
  const box = useRef<HTMLSpanElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const open = pos !== null

  const commit = (v: string) => {
    setDraft(null)
    if (v === current) return
    setInner(v)
    onChange?.({ target: { value: v } })
  }
  const show = () => {
    const r = box.current?.getBoundingClientRect()
    if (disabled || !r) return
    const base = isDate(current) ? current : min && isDate(min) ? min : iso(new Date())
    setMonth(startOfMonth(parseISO(base)))
    const left = Math.max(8, Math.min(r.left, innerWidth - POP_W - 8))
    setPos(innerHeight - r.bottom < POP_H && r.top > innerHeight - r.bottom ? { left, bottom: innerHeight - r.top + 4 } : { left, top: r.bottom + 4 })
  }
  const pick = (v: string) => { commit(v); setPos(null) }

  useEffect(() => {
    if (!open) return
    const inside = (t: EventTarget | null) => t instanceof Node && (!!box.current?.contains(t) || !!pop.current?.contains(t))
    const out = (e: Event) => { if (!inside(e.target)) setPos(null) }
    // 대화상자의 Esc(닫기)보다 먼저 받아 달력만 닫는다
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setPos(null) } }
    document.addEventListener('pointerdown', out)
    window.addEventListener('scroll', out, true); window.addEventListener('resize', out)
    window.addEventListener('keydown', esc, true)
    return () => {
      document.removeEventListener('pointerdown', out)
      window.removeEventListener('scroll', out, true); window.removeEventListener('resize', out)
      window.removeEventListener('keydown', esc, true)
    }
  }, [open])

  const first = startOfWeek(month)
  const today = iso(new Date())
  return (
    <span ref={box} className={cx(s.wrap, className)} style={style}>
      <input type="text" inputMode="numeric" className={s.input} aria-label={label} placeholder="YYYY-MM-DD" maxLength={10} disabled={disabled}
        value={draft ?? current}
        onChange={(e) => {
          const v = e.target.value
          if (v === '' || (isDate(v) && !(min && v < min))) commit(v)
          else setDraft(v)
        }}
        onBlur={() => setDraft(null)}
        onClick={show}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); show() }
          if (e.key === 'Tab') setPos(null)
        }} />
      {/* 마우스용. 라벨 이름에 섞이지 않게 읽기 도구에는 숨긴다 (키보드는 입력창에서 ↓) */}
      <button type="button" className={s.icon} tabIndex={-1} aria-hidden="true" disabled={disabled} onClick={() => (open ? setPos(null) : show())}><CalendarDays size={14} /></button>
      {pos && createPortal(
        // data-peek-keep: 노드 미리보기 패널 안에서 열어도 패널 바깥 클릭으로 보지 않게
        <div ref={pop} className={s.pop} style={pos} role="dialog" aria-label={`${label ?? '날짜'} 달력`} data-peek-keep="true" onClick={(e) => e.stopPropagation()}>
          <div className={s.head}>
            <IconButton icon={ChevronLeft} size="sm" label="이전 달" onClick={() => setMonth(addMonths(month, -1))} />
            <b>{format(month, 'yyyy년 M월')}</b>
            <IconButton icon={ChevronRight} size="sm" label="다음 달" onClick={() => setMonth(addMonths(month, 1))} />
          </div>
          <div className={s.grid}>
            {['일', '월', '화', '수', '목', '금', '토'].map((d) => <span key={d} className={s.week}>{d}</span>)}
            {Array.from({ length: 42 }, (_, i) => addDays(first, i)).map((d) => {
              const v = iso(d)
              return (
                <button key={v} type="button" aria-label={v} aria-pressed={v === current} disabled={!!min && v < min} onClick={() => pick(v)}
                  className={cx(s.day, d.getMonth() !== month.getMonth() && s.other, v === today && s.today, v === current && s.on)}>{d.getDate()}</button>
              )
            })}
          </div>
          <div className={s.foot}>
            <button type="button" onClick={() => pick('')}>지우기</button>
            <button type="button" disabled={!!min && today < min} onClick={() => pick(today)}>오늘</button>
          </div>
        </div>, document.body)}
    </span>
  )
}
