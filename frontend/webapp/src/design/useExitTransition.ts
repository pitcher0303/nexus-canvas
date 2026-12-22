// 닫힐 때 애니메이션이 끝날 때까지 그려 두기. open이 false가 되면 ms 뒤에 mounted=false
import { useEffect, useState } from 'react'

export function useExitTransition(open: boolean, ms = 160) {
  const [mounted, setMounted] = useState(open)
  // 렌더 중 상태 맞추기 (React 권장 방식: 이전 값과 비교해 바로 갱신)
  if (open && !mounted) setMounted(true)
  useEffect(() => {
    if (open || !mounted) return
    const t = setTimeout(() => setMounted(false), ms)
    return () => clearTimeout(t)
  }, [open, mounted, ms])
  return { mounted, closing: mounted && !open }
}
