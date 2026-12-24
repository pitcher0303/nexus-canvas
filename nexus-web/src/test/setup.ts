import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { useToastStore } from '@/design/toast'
import { handlers, resetUsers } from '@/mocks/handlers'
import { resetActivity } from '@/mocks/activity'
import { resetChat } from '@/mocks/chatMutations'
import { resetFiles } from '@/mocks/files'
import { resetStore } from '@/mocks/mutations'
import { useContextMenuStore } from '@/shared/contextMenu'
import { useDialogs } from '@/stores/dialogs'
import { useMiniStore } from '@/stores/mini'
import { usePaletteStore } from '@/stores/palette'
import { useUiStore } from '@/stores/ui'
import { useViewStore } from '@/stores/viewState'

// 사내 PC에서는 jsdom이 느려 findBy 기본 1초로는 모자란다
configure({ asyncUtilTimeout: 10_000 })

// 테스트도 화면과 같은 가짜 API를 쓴다
export const server = setupServer(...handlers)
beforeAll(() => server.listen())
afterEach(() => {
  server.resetHandlers(); cleanup(); localStorage.clear(); resetStore(); resetChat(); resetActivity(); resetUsers(); resetFiles()
  // 전역 저장소는 테스트마다 처음 상태로
  useUiStore.setState(useUiStore.getInitialState(), true)
  useToastStore.setState(useToastStore.getInitialState(), true)
  useContextMenuStore.setState(useContextMenuStore.getInitialState(), true)
  useMiniStore.setState(useMiniStore.getInitialState(), true)
  usePaletteStore.setState(usePaletteStore.getInitialState(), true)
  useDialogs.setState(useDialogs.getInitialState(), true)
  useViewStore.setState(useViewStore.getInitialState(), true)
})
afterAll(() => server.close())
