// WeekRow: 한 주 = CSS grid. 1행 날짜, 다음 줄들 = 막대 레인(겹치지 않게), 마지막 줄 = 하루짜리 Todo
import { format, parseISO } from 'date-fns'
import { Flag, Plus } from 'lucide-react'
import type { CSSProperties, PointerEvent } from 'react'
import { Avatar } from '@/design/display'
import { cx } from '@/design/cx'
import type { Node, Focus, User } from '@/domain/types'
import { NodeTarget } from '@/features/node/NodeTarget'
import { TodoTarget } from '@/features/todo/TodoTarget'
import type { PlacedSpan } from './calendarLayout'
import s from './calendar.module.css'

export interface BarGrab { kind: 'node' | 'todo'; id: string; grab: string }

interface Props {
  week: string[]
  placed: PlacedSpan[]
  singles: Focus[]
  nodeById: Map<string, Node>
  todoById: Map<string, Focus>
  userById: Map<string, User>
  colorOf: (n: Node) => string
  isDoneNode: (n: Node) => boolean
  month?: number
  today: string
  selected: string
  maxLanes: number | null
  onSelect: (d: string) => void
  onAdd: (d: string) => void
  onMore?: () => void
  onDrag: (e: PointerEvent<HTMLElement>, g: BarGrab) => void
  tall?: boolean
}

export function WeekRow(p: Props) {
  const lanes = Math.max(0, ...p.placed.map((x) => x.lane + 1))
  const shownLanes = p.maxLanes === null ? lanes : Math.min(lanes, p.maxLanes)
  const hidden = p.placed.filter((x) => x.lane >= shownLanes).length
  const grabDay = (e: PointerEvent<HTMLElement>, col: number, len: number) => {
    const r = e.currentTarget.getBoundingClientRect()
    return p.week[Math.min(6, col + Math.floor(((e.clientX - r.left) / Math.max(1, r.width)) * len))]!
  }
  return (
    <div className={cx(s.week, p.tall && s.tall)} style={{ '--lanes': shownLanes } as CSSProperties}>
      {p.week.map((d, i) => {
        const dt = parseISO(d)
        return (
          <div key={d} data-day={d} className={cx(s.cell, (i === 0 || i === 6) && s.weekend, p.month !== undefined && dt.getMonth() !== p.month && s.other, d === p.today && s.isToday, d === p.selected && s.selected)}
            style={{ gridColumn: i + 1 }} onClick={() => p.onSelect(d)}>
            <span className={s.date}>{dt.getDate() === 1 ? format(dt, 'M/d') : dt.getDate()}</span>
            <button type="button" className={s.add} aria-label={`${format(dt, 'M월 d일')} Todo 추가`} onClick={(e) => { e.stopPropagation(); p.onAdd(d) }}><Plus size={13} /></button>
          </div>
        )
      })}
      {p.placed.filter((x) => x.lane < shownLanes).map((x) => {
        const style = { gridColumn: `${x.col + 1} / span ${x.len}`, gridRow: x.lane + 2 } as CSSProperties
        const cls = cx(s.bar, x.cutStart && s.cutStart, x.cutEnd && s.cutEnd)
        const down = (e: PointerEvent<HTMLElement>) => p.onDrag(e, { kind: x.kind, id: x.id, grab: grabDay(e, x.col, x.len) })
        if (x.kind === 'todo') {
          const t = p.todoById.get(x.id)!
          return <TodoTarget key={`t-${x.id}`} todoId={x.id} context="calendarBar" className={cx(cls, s.todoBar, t.done && s.barDone)} style={style}
            extra={{ onPointerDown: down, 'data-cal-bar': '' }}>{t.title}</TodoTarget>
        }
        const n = p.nodeById.get(x.id)!
        const u = n.assigneeId ? p.userById.get(n.assigneeId) : undefined
        return (
          <NodeTarget key={`n-${x.id}`} nodeId={x.id} context="calendarBar" className={cx(cls, p.isDoneNode(n) && s.barDone)}
            style={{ ...style, '--c': p.colorOf(n) } as CSSProperties} extra={{ onPointerDown: down, 'data-cal-bar': '' }}>
            <b>{n.key}</b><span className={s.barTitle}>{n.title}</span>
            {!x.cutEnd && n.due && <Flag size={11} className={s.flag} />}
            {u && <Avatar user={u} size={16} />}
          </NodeTarget>
        )
      })}
      <div className={s.singles} style={{ gridRow: shownLanes + 2 }}>
        {p.week.map((d, i) => (
          <div key={d} style={{ gridColumn: i + 1 }} className={s.singleCol}>
            {p.singles.filter((t) => t.date === d).map((t) => (
              <TodoTarget key={t.id} todoId={t.id} context="calendarCell" className={cx(s.single, t.done && s.barDone)}
                extra={{ onPointerDown: (e: PointerEvent<HTMLElement>) => p.onDrag(e, { kind: 'todo', id: t.id, grab: d }), 'data-cal-bar': '' }}>
                <span className={s.tick} />{t.title}
              </TodoTarget>
            ))}
          </div>
        ))}
      </div>
      {hidden > 0 && p.onMore && <button type="button" className={s.more} style={{ gridRow: shownLanes + 3 }} onClick={p.onMore}>{hidden}개 더보기</button>}
    </div>
  )
}
