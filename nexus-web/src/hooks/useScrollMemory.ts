// 스크롤 위치 기억: 화면을 떠났다 돌아오면 같은 위치로. 위치는 viewState 저장소에 key별로 둔다
import { useEffect, type RefObject } from 'react'
import { useViewStore } from '@/stores/viewState'

export function useScrollMemory(key: string, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const saved = useViewStore.getState().values[`scroll:${key}`] as [number, number] | undefined
    // 내용이 그려진 뒤에 맞춘다
    const raf = requestAnimationFrame(() => { if (saved) { el.scrollLeft = saved[0]; el.scrollTop = saved[1] } })
    let t = 0
    const onScroll = () => {
      window.clearTimeout(t)
      t = window.setTimeout(() => useViewStore.getState().setValue(`scroll:${key}`, [el.scrollLeft, el.scrollTop]), 120)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => { cancelAnimationFrame(raf); window.clearTimeout(t); el.removeEventListener('scroll', onScroll) }
  }, [key, ref])
}
