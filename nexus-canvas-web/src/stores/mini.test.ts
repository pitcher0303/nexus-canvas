import { beforeEach, describe, expect, it } from 'vitest'
import { useMiniStore } from './mini'

describe('작은 창 독', () => {
  beforeEach(() => useMiniStore.setState({ wins: [], active: null }))

  it('모두 닫기는 최소화해 둔 창만 닫고 펼쳐 둔 창은 남긴다', () => {
    const st = useMiniStore.getState()
    st.open('room', 'a'); st.open('room', 'b'); st.open('thread', 'n1')
    expect(useMiniStore.getState().active).toBe('thread:n1')
    useMiniStore.getState().closeMinimized()
    expect(useMiniStore.getState().wins.map((w) => w.key)).toEqual(['thread:n1'])
    expect(useMiniStore.getState().active).toBe('thread:n1')
  })

  it('펼친 창이 없으면 모두 닫힌다', () => {
    const st = useMiniStore.getState()
    st.open('room', 'a'); st.open('room', 'b'); st.minimize()
    useMiniStore.getState().closeMinimized()
    expect(useMiniStore.getState().wins).toEqual([])
  })
})
