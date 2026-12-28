// 캘린더 배치 (docs/nexus-canvas-web/old/react-spec/09-pages.md CalendarPage). 순수 함수: 주 나누기, 막대를 겹치지 않는 레인에 놓기
import { addDays, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import type { IsoDate } from '@/domain/types'

const iso = (d: Date) => format(d, 'yyyy-MM-dd')

/** 달력에 그릴 주 목록 (일요일 시작). 각 주는 날짜 7개 */
export function weeksOfMonth(anchor: IsoDate): IsoDate[][] {
  const first = startOfWeek(startOfMonth(parseISO(anchor)))
  const last = endOfWeek(endOfMonth(parseISO(anchor)))
  const weeks: IsoDate[][] = []
  for (let d = first; d <= last; d = addDays(d, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => iso(addDays(d, i))))
  return weeks
}

export const weekOf = (day: IsoDate): IsoDate[] => { const s = startOfWeek(parseISO(day)); return Array.from({ length: 7 }, (_, i) => iso(addDays(s, i))) }

export interface Span { id: string; kind: 'node' | 'todo'; start: IsoDate; end: IsoDate }
export interface PlacedSpan extends Span { lane: number; col: number; len: number; cutStart: boolean; cutEnd: boolean }

/**
 * 한 주에 걸치는 막대를 레인에 놓는다. 시작이 이른 것·긴 것부터, 겹치지 않는 가장 위 레인.
 * col = 주 안의 시작 칸(0~6), len = 칸 수, cut* = 주 밖으로 이어지는지
 */
export function layoutWeek(week: IsoDate[], spans: Span[]): PlacedSpan[] {
  const first = week[0]!, last = week[6]!
  const inWeek = spans.filter((s) => s.end >= first && s.start <= last)
    .sort((a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end) || a.id.localeCompare(b.id))
  const lanes: number[] = []   // 레인마다 마지막으로 차지한 칸
  return inWeek.map((s) => {
    const col = s.start < first ? 0 : week.indexOf(s.start)
    const endCol = s.end > last ? 6 : week.indexOf(s.end)
    let lane = lanes.findIndex((used) => used < col)
    if (lane < 0) { lane = lanes.length; lanes.push(-1) }
    lanes[lane] = endCol
    return { ...s, lane, col, len: endCol - col + 1, cutStart: s.start < first, cutEnd: s.end > last }
  })
}
