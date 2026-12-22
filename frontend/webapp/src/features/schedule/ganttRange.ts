// 간트 보기 범위와 하루 폭 (docs/react-spec/08-schedule.md GanttToolbar · GanttTimeline). 순수 함수
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import type { IsoDate, Node } from '@/domain/types'

export type RangeKey = '2w' | '6w' | '3m' | 'all' | 'custom'
export const RANGES: [RangeKey, string][] = [['2w', '2주'], ['6w', '6주'], ['3m', '3개월'], ['all', '프로젝트 전체'], ['custom', '직접 지정']]

const iso = (d: Date) => format(d, 'yyyy-MM-dd')

/** 범위 시작·끝 (둘 다 포함) */
export function rangeOf(key: RangeKey, today: Date, nodes: Node[], custom?: [IsoDate, IsoDate]): [IsoDate, IsoDate] {
  if (key === 'custom' && custom && custom[0] <= custom[1]) return custom
  if (key === '2w') return [iso(addDays(today, -3)), iso(addDays(today, 10))]
  if (key === '3m') return [iso(addDays(today, -14)), iso(addDays(today, 76))]
  if (key === 'all') {
    const dates = nodes.flatMap((n) => [n.start, n.due]).filter((d): d is string => !!d).sort()
    if (dates.length) return [iso(addDays(parseISO(dates[0]!), -2)), iso(addDays(parseISO(dates.at(-1)!), 2))]
  }
  return [iso(addDays(today, -7)), iso(addDays(today, 34))]
}

export const daysBetween = (from: IsoDate, to: IsoDate) => differenceInCalendarDays(parseISO(to), parseISO(from)) + 1
export const dayList = (from: IsoDate, to: IsoDate) => Array.from({ length: daysBetween(from, to) }, (_, i) => iso(addDays(parseISO(from), i)))
export const shiftDay = (d: IsoDate, n: number) => iso(addDays(parseISO(d), n))
/** 날짜 → 범위 시작부터 며칠째 (0부터) */
export const offsetOf = (from: IsoDate, d: IsoDate) => differenceInCalendarDays(parseISO(d), parseISO(from))

/** 하루 폭: 화면 가로를 꽉 채우도록, 최소 10px */
export const dayWidthFor = (timelineWidth: number, days: number) => Math.max(10, Math.floor(timelineWidth / Math.max(1, days)))
