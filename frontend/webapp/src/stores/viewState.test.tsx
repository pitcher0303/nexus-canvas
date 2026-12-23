// 화면을 떠났다 돌아와도 보던 상태가 남는지
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useViewState } from './viewState'

describe('useViewState', () => {
  it('언마운트 뒤 다시 그려도 마지막 값을 돌려준다', () => {
    const first = renderHook(() => useViewState('t:view', 'month'))
    expect(first.result.current[0]).toBe('month')
    act(() => first.result.current[1]('week'))
    expect(first.result.current[0]).toBe('week')
    first.unmount()
    const again = renderHook(() => useViewState('t:view', 'month'))
    expect(again.result.current[0]).toBe('week')
  })

  it('함수로 바꾸면 이전 값을 받는다', () => {
    const { result } = renderHook(() => useViewState('t:n', 1))
    act(() => result.current[1]((n) => n + 1))
    act(() => result.current[1]((n) => n + 1))
    expect(result.current[0]).toBe(3)
  })
})
