// FamilyLines: 상위 → 하위 연결선. 카드 위를 지나지 않게 카드 옆 → 컬럼 사이 틈 → (먼 컬럼이면 보드 위 통로) → 대상 틈 → 하위 카드 옆
// 카드([data-card])와 컬럼([data-col]) 위치를 그린 뒤에 재서 스크롤 영역 기준 좌표로 그린다
import { useLayoutEffect, useState, type RefObject } from 'react'
import { cx } from '@/design/cx'
import s from './kanban.module.css'

export interface FamilyLink { from: string; to: string; done: boolean; rootId: string }
interface Drawn extends FamilyLink { d: string; sx: number; sy: number }

const CORRIDOR = 14

export function FamilyLines({ scroller, links, activeRoot }: { scroller: RefObject<HTMLElement | null>; links: FamilyLink[]; activeRoot: string | null }) {
  const [paths, setPaths] = useState<{ w: number; h: number; items: Drawn[] }>({ w: 0, h: 0, items: [] })
  // 목록 내용이 같으면 다시 재지 않는다 (배열은 매번 새로 만들어지므로 글자 키로 비교)
  const key = links.map((l) => `${l.from}>${l.to}:${l.done ? 1 : 0}`).join('|')
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const measure = () => {
      const base = el.getBoundingClientRect()
      const ox = el.scrollLeft - base.left, oy = el.scrollTop - base.top
      const cols = [...el.querySelectorAll<HTMLElement>('[data-col]')].map((c) => { const r = c.getBoundingClientRect(); return { l: r.left + ox, r: r.right + ox } })
      const colOf = (x: number) => cols.findIndex((c) => x >= c.l - 1 && x <= c.r + 1)
      const gapRight = (i: number) => { const c = cols[i]!, n = cols[i + 1]; return n ? (c.r + n.l) / 2 : c.r + 8 }
      const gapLeft = (i: number) => { const c = cols[i]!, p = cols[i - 1]; return p ? (p.r + c.l) / 2 : c.l - 8 }
      const rect = (id: string) => {
        const c = el.querySelector<HTMLElement>(`[data-card="${id.replace(/"/g, '\\"')}"]`)
        if (!c || !c.offsetParent) return null
        const r = c.getBoundingClientRect()
        return { l: r.left + ox, r: r.right + ox, y: r.top + oy + Math.min(r.height / 2, 22) }
      }
      const items: Drawn[] = []
      for (const link of links) {
        const p = rect(link.from), c = rect(link.to)
        if (!p || !c) continue
        const a = colOf(p.l), b = colOf(c.l)
        if (a < 0 || b < 0) continue
        let d: string, sx: number
        if (b > a) { sx = p.r; d = b === a + 1 ? `M${sx} ${p.y}H${gapRight(a)}V${c.y}H${c.l - 3}` : `M${sx} ${p.y}H${gapRight(a)}V${CORRIDOR}H${gapLeft(b)}V${c.y}H${c.l - 3}` }
        else if (b < a) { sx = p.l; d = b === a - 1 ? `M${sx} ${p.y}H${gapLeft(a)}V${c.y}H${c.r + 3}` : `M${sx} ${p.y}H${gapLeft(a)}V${CORRIDOR}H${gapRight(b)}V${c.y}H${c.r + 3}` }
        else { sx = p.r; d = `M${sx} ${p.y}H${gapRight(a)}V${c.y}H${c.r + 3}` }
        items.push({ ...link, d, sx, sy: p.y })
      }
      setPaths({ w: el.scrollWidth, h: el.scrollHeight, items })
    }
    const raf = requestAnimationFrame(measure)
    if (typeof ResizeObserver === 'undefined') return () => cancelAnimationFrame(raf)
    const ro = new ResizeObserver(() => measure())
    ro.observe(el)
    for (const c of el.querySelectorAll('[data-col]')) ro.observe(c)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [scroller, key]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <svg className={s.lines} width={paths.w} height={paths.h} aria-hidden="true">
      <defs>
        <marker id="fl-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="context-stroke" /></marker>
      </defs>
      {paths.items.map((p) => (
        <g key={`${p.from}-${p.to}`} className={cx(s.line, p.done && s.lineDone, activeRoot && (p.rootId === activeRoot ? s.lineOn : s.lineOff))}>
          <path d={p.d} markerEnd="url(#fl-arrow)" />
          <circle cx={p.sx} cy={p.sy} r={3.5} />
        </g>
      ))}
    </svg>
  )
}
