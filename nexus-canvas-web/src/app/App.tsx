import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { setUnauthorizedHandler } from '@/domain/api'
import { router } from './router'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
})

export function App() {
  // 서버가 401(로그인 필요)을 주면 캐시를 비우고 로그인 화면으로 보낸다. 이미 로그인 화면이면 그대로 둔다
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (/^\/(login|signup|setup)(\/|$)/.test(router.state.location.pathname)) return   // 로그인 전 화면
      queryClient.clear()
      void router.navigate('/login')
    })
    return () => setUnauthorizedHandler(null)
  }, [])
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
