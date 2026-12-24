import { describe, expect, it } from 'vitest'
import type { Node } from '@/domain/types'
import { dayList, dayWidthFor, offsetOf, rangeOf } from './ganttRange'

const today = new Date(2025, 2, 14)
const n = (start: string | null, due: string | null) => ({ start, due }) as Node

describe('간트 범위', () => {
  it('프리셋 범위와 스페이스 전체(앞뒤 2일 여유)', () => {
    expect(rangeOf('2w', today, [])).toEqual(['2025-03-11', '2025-03-24'])
    expect(rangeOf('all', today, [n('2025-03-01', '2025-03-05'), n(null, '2025-04-10')])).toEqual(['2025-02-27', '2025-04-12'])
    expect(rangeOf('custom', today, [], ['2025-03-01', '2025-03-31'])).toEqual(['2025-03-01', '2025-03-31'])
  })

  it('하루 폭은 화면을 채우되 최소 10px', () => {
    expect(dayWidthFor(1400, 14)).toBe(100)
    expect(dayWidthFor(600, 90)).toBe(10)
    expect(dayList('2025-03-30', '2025-04-02')).toEqual(['2025-03-30', '2025-03-31', '2025-04-01', '2025-04-02'])
    expect(offsetOf('2025-03-30', '2025-04-02')).toBe(3)
  })
})
