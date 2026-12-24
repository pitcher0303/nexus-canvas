import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/design/tokens.css'
import { App } from '@/app/App'

// 개발 모드에서는 가짜 API(MSW)를 켠다. VITE_MOCK=off 로 실행하면 실제 백엔드로 요청한다
async function enableMocks() {
  if (!import.meta.env.DEV || import.meta.env.VITE_MOCK === 'off') return
  const { worker } = await import('@/mocks/browser')
  await worker.start()
}

enableMocks().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
