// 화면별 보던 상태 (필터·보기·스크롤·마지막 주소). 다른 메뉴에 갔다 와도 그대로 보이게 메모리에 둔다
import { useCallback } from 'react'
import { create } from 'zustand'

interface ViewStore {
  values: Record<string, unknown>
  /** 메뉴별 마지막 주소 ('/timeline' → '/timeline?tab=sprint') */
  last: Record<string, string>
  setValue: (key: string, v: unknown) => void
  setLast: (section: string, path: string) => void
}

export const useViewStore = create<ViewStore>((set) => ({
  values: {},
  last: {},
  setValue: (key, v) => set((st) => ({ values: { ...st.values, [key]: v } })),
  setLast: (section, path) => set((st) => (st.last[section] === path ? st : { last: { ...st.last, [section]: path } })),
}))

/** useState와 같지만 값이 화면을 떠나도 남는다. key는 '화면:항목' (예: 'calendar:view') */
export function useViewState<T>(key: string, init: T): [T, (v: T | ((prev: T) => T)) => void] {
  const has = useViewStore((st) => key in st.values)
  const stored = useViewStore((st) => st.values[key]) as T
  const value = has ? stored : init
  const set = useCallback((v: T | ((prev: T) => T)) => {
    const st = useViewStore.getState()
    const prev = (key in st.values ? st.values[key] : init) as T
    st.setValue(key, typeof v === 'function' ? (v as (p: T) => T)(prev) : v)
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return [value, set]
}
