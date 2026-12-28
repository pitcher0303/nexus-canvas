// 간트 보기 범위와 하루 폭 (docs/nexus-canvas-web/old/react-spec/08-schedule.md GanttToolbar · GanttTimeline). 순수 함수
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import type { IsoDate, Node } from '@/domain/types'

export type RangeKey = '2w' | '6w' | '3m' | 'all' | 'custom'
export const RANGES: [RangeKey, string][] = [['2w', '2주'], ['6w', '6주'], ['3m', '3개월'], ['all', '스페이스 전체'], ['custom', '직접 지정']]

const iso = (d: Date) => format(d, 'yyyy-MM-dd')

/** 앞뒤로 옮길 수 있는 범위 (오늘 기준 고정 길이). 프로젝트 전체·직접 지정은 옮기지 않는다 */
export const canShift = (key: RangeKey) => key === '2w' || key === '6w' || key === '3m'

/** 범위 시작·끝 (둘 다 포함). shift = 오늘 기준 위치에서 옮긴 날 수 */
export function rangeOf(key: RangeKey, today: Date, nodes: Node[], custom?: [IsoDate, IsoDate], shift = 0): [IsoDate, IsoDate] {
  if (key === 'custom' && custom && custom[0] <= custom[1]) return custom
  if (key === 'all') {
    const dates = nodes.flatMap((n) => [n.start, n.due]).filter((d): d is string => !!d).sort()
    if (dates.length) return [iso(addDays(parseISO(dates[0]!), -2)), iso(addDays(parseISO(dates.at(-1)!), 2))]
  }
  const [a, b] = key === '2w' ? [-3, 10] : key === '3m' ? [-14, 76] : [-7, 34]
  const s = canShift(key) ? shift : 0
  return [iso(addDays(today, a + s)), iso(addDays(today, b + s))]
}

/** 날짜 d가 범위 시작에서 margin일 뒤에 오도록 하는 shift (오늘 기준 위치에서) */
export function shiftToShow(key: RangeKey, today: Date, nodes: Node[], d: IsoDate, margin: number) {
  const [base] = rangeOf(key, today, nodes, undefined, 0)
  return offsetOf(base, d) - margin
}

export const daysBetween = (from: IsoDate, to: IsoDate) => differenceInCalendarDays(parseISO(to), parseISO(from)) + 1
export const dayList = (from: IsoDate, to: IsoDate) => Array.from({ length: daysBetween(from, to) }, (_, i) => iso(addDays(parseISO(from), i)))
export const shiftDay = (d: IsoDate, n: number) => iso(addDays(parseISO(d), n))
/** 날짜 → 범위 시작부터 며칠째 (0부터) */
export const offsetOf = (from: IsoDate, d: IsoDate) => differenceInCalendarDays(parseISO(d), parseISO(from))

/** 하루 폭: 화면 가로를 꽉 채우도록, 최소 10px */
export const dayWidthFor = (timelineWidth: number, days: number) => Math.max(10, Math.floor(timelineWidth / Math.max(1, days)))
