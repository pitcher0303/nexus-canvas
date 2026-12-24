import { describe, expect, it } from 'vitest'
import { DONE_COLOR, FIRST_COLOR, STATUS_COLORS, statusColor } from './statusColors'
import type { Project } from './types'

const project = (statuses: Project['statuses']): Project => ({ id: 'p', key: 'P', name: 'P', desc: '', members: [], pinned: false, statuses })

describe('스테이지 색', () => {
  it('고른 색이 없으면 첫 스테이지 회색, 완료 초록, 나머지는 순서대로', () => {
    const p = project([{ id: 'a', name: '할 일' }, { id: 'b', name: '진행' }, { id: 'c', name: '완료', done: true }])
    expect(statusColor(p, 'a')).toBe(FIRST_COLOR)
    expect(statusColor(p, 'c')).toBe(DONE_COLOR)
    expect(STATUS_COLORS.map((c) => c.value)).toContain(statusColor(p, 'b'))
  })
  it('스테이지에 고른 색이 있으면 그 색', () => {
    const pink = STATUS_COLORS.find((c) => c.name === '분홍')!.value
    const p = project([{ id: 'a', name: '할 일', color: pink }, { id: 'c', name: '완료', done: true, color: pink }])
    expect(statusColor(p, 'a')).toBe(pink)
    expect(statusColor(p, 'c')).toBe(pink)
  })
})
