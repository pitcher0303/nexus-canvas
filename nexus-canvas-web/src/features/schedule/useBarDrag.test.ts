import { describe, expect, it } from 'vitest'
import { clampEdge, previewPeriod } from './useBarDrag'

const n = { start: '2025-03-10', due: '2025-03-14' }

describe('간트 막대 끝 끌기', () => {
  it('시작은 마감을, 마감은 시작을 넘지 못한다 (하루짜리까지)', () => {
    expect(clampEdge('start', 10, n.start, n.due)).toBe(4)
    expect(clampEdge('start', -3, n.start, n.due)).toBe(-3)
    expect(clampEdge('end', -10, n.start, n.due)).toBe(-4)
    expect(clampEdge('end', 2, n.start, n.due)).toBe(2)
    expect(clampEdge('move', -10, n.start, n.due)).toBe(-10)
  })

  it('끄는 동안 보이는 기간: 시작만 · 마감만 · 둘 다', () => {
    expect(previewPeriod(n, 'start', -2)).toEqual(['2025-03-08', '2025-03-14'])
    expect(previewPeriod(n, 'end', 3)).toEqual(['2025-03-10', '2025-03-17'])
    expect(previewPeriod(n, 'move', 1)).toEqual(['2025-03-11', '2025-03-15'])
  })
})
