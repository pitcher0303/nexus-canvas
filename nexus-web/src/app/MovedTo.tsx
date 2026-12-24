// 예전 주소 → 새 주소로 넘기기. 뒤의 ?tab= 같은 값과 #은 그대로 (router.tsx의 OLD_PATHS)
import { Navigate, useLocation } from 'react-router'

export function MovedTo({ to }: { to: string }) {
  const { search, hash } = useLocation()
  return <Navigate to={`${to}${search}${hash}`} replace />
}
