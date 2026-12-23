// YearMonthPicker: 달력 제목 옆 버튼. 누르면 연도(‹ ›)와 12달 칸이 뜨고, 달을 고르면 그 달로 이동
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import s from './calendar.module.css'

export function YearMonthPicker({ value, onPick }: { value: string; onPick: (firstDay: string) => void }) {
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(() => Number(value.slice(0, 4)))
  const box = useRef<HTMLDivElement>(null)
  const curY = Number(value.slice(0, 4)), curM = Number(value.slice(5, 7))
  const thisY = new Date().getFullYear(), thisM = new Date().getMonth() + 1
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', off)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc) }
  }, [open])
  const toggle = () => { setYear(curY); setOpen(!open) }
  const pick = (m: number) => { onPick(`${year}-${String(m).padStart(2, '0')}-01`); setOpen(false) }
  return (
    <div ref={box} className={s.ymWrap}>
      <button type="button" className={s.ymBtn} aria-expanded={open} aria-haspopup="dialog" onClick={toggle}>연·월 이동<ChevronDown size={14} /></button>
      {open && (
        <div className={s.ymPop} role="dialog" aria-label="연·월 선택">
          <div className={s.ymHead}>
            <IconButton icon={ChevronLeft} size="sm" label="이전 해" onClick={() => setYear(year - 1)} />
            <b>{year}년</b>
            <IconButton icon={ChevronRight} size="sm" label="다음 해" onClick={() => setYear(year + 1)} />
          </div>
          <div className={s.ymGrid}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <button key={m} type="button" onClick={() => pick(m)} aria-pressed={year === curY && m === curM}
                className={cx(year === curY && m === curM && s.ymOn, year === thisY && m === thisM && s.ymNow)}>{m}월</button>
            ))}
          </div>
          {year !== thisY && <button type="button" className={s.ymThis} onClick={() => setYear(thisY)}>올해로</button>}
        </div>
      )}
    </div>
  )
}
