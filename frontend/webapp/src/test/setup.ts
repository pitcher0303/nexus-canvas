import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { useToastStore } from '@/design/toast'
import { handlers } from '@/mocks/handlers'
import { resetStore } from '@/mocks/mutations'
import { useContextMenuStore } from '@/shared/contextMenu'
import { useUiStore } from '@/stores/ui'

// 테스트도 화면과 같은 가짜 API를 쓴다
export const server = setupServer(...handlers)
beforeAll(() => server.listen())
afterEach(() => {
  server.resetHandlers(); cleanup(); localStorage.clear(); resetStore()
  // 전역 저장소는 테스트마다 처음 상태로
  useUiStore.setState(useUiStore.getInitialState(), true)
  useToastStore.setState(useToastStore.getInitialState(), true)
  useContextMenuStore.setState(useContextMenuStore.getInitialState(), true)
})
afterAll(() => server.close())
