// 마감 표시 규칙: 지남 = 빨강(late), 2일 이내 = 주황(soon). 완료면 강조하지 않는다
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import type { IsoDate } from '@/domain/types'

export type DueTone = 'late' | 'soon' | 'normal'

export function dueTone(due: IsoDate, done = false, today: Date = new Date()): DueTone {
  if (done) return 'normal'
  const diff = differenceInCalendarDays(parseISO(due), today)
  if (diff < 0) return 'late'
  if (diff <= 2) return 'soon'
  return 'normal'
}

/** '3/14', 오늘·내일·어제는 말로 */
export function dueText(due: IsoDate, today: Date = new Date()) {
  const diff = differenceInCalendarDays(parseISO(due), today)
  if (diff === 0) return '오늘'
  if (diff === 1) return '내일'
  if (diff === -1) return '어제'
  return format(parseISO(due), 'M/d')
}
