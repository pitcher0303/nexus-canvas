import { describe, expect, it } from 'vitest'
import { layoutWeek, weekOf, weeksOfMonth } from './calendarLayout'

describe('캘린더 배치', () => {
  it('달의 주는 일요일부터 7일씩, 앞뒤 달 날짜를 채운다', () => {
    const weeks = weeksOfMonth('2025-03-14')
    expect(weeks[0]![0]).toBe('2025-02-23')
    expect(weeks.at(-1)![6]).toBe('2025-04-05')
    expect(weeks).toHaveLength(6)
    expect(weekOf('2025-03-14')[0]).toBe('2025-03-09')
  })

  it('겹치는 막대는 다른 레인, 주 밖으로 이어지면 잘린 표시', () => {
    const week = weekOf('2025-03-12')   // 3/9 ~ 3/15
    const r = layoutWeek(week, [
      { id: 'a', kind: 'node', start: '2025-03-05', end: '2025-03-11' },
      { id: 'b', kind: 'node', start: '2025-03-10', end: '2025-03-20' },
      { id: 'c', kind: 'todo', start: '2025-03-13', end: '2025-03-14' },
      { id: 'x', kind: 'node', start: '2025-03-16', end: '2025-03-17' },
    ])
    expect(r.map((p) => [p.id, p.lane, p.col, p.len, p.cutStart, p.cutEnd])).toEqual([
      ['a', 0, 0, 3, true, false], ['b', 1, 1, 6, false, true], ['c', 0, 4, 2, false, false],
    ])
  })
})
